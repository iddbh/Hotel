# 修改报告

## #1 — Util 包修复（2026-06-29）

### 修改文件

| 文件 | 行数变化 | 严重程度 |
|---|---|---|
| `src/main/java/com/sym/hotel/Util/MailTest.java` | 重写 | 🔴 高 |
| `src/main/java/com/sym/hotel/Util/JwtUtil.java` | 5行 | 🟡 中 |

### MailTest.java — 4 项修复

**1. 文件读取路径硬编码 → 类路径加载**

```diff
- Files.newInputStream(Paths.get("src/main/resources/static/mail.properties"))
+ MailTest.class.getClassLoader().getResourceAsStream("static/mail.properties")
```

原因：`Paths.get("src/main/...")` 依赖 JVM 工作目录。IDE 中工作目录是项目根，Docker/JAR 部署后文件在 JAR 内部（`BOOT-INF/classes/`），`Files.newInputStream` 会抛 `NoSuchFileException`，注册功能完全不可用。

**2. 邮箱密码硬编码 → 环境变量**

```diff
- String password = "chenYIshu123";
+ String password = System.getenv("MAIL_PASSWORD");
```

原因：明文密码不应出现在代码中。改为从环境变量 `MAIL_PASSWORD` 读取，未设置时抛出明确错误提示。部署时通过 `docker-compose.prod.yml` 或 `.env` 注入。

**3. 验证码不均匀分布 → SecureRandom + 补零**

```diff
- Random r = new Random();
- String code = String.valueOf(r.nextInt(100000) + 100000);  // 100000~199999
+ SecureRandom sr = new SecureRandom();
+ String code = String.format("%06d", sr.nextInt(1_000_000)); // 000000~999999
```

原因：旧代码永远生成 1xxxxx 格式的验证码（范围 100000~199999），第一位固定为 1。`String.format("%06d", n)` 保证 6 位补零输出（如 `000037`），`SecureRandom` 替代 `Random` 提高密码学强度。

**4. 移除调试输出**

```diff
- System.out.println(props.getProperty("mail.smtp.socketFactory.class"));
```

### JwtUtil.java — 1 项修复

**5. `createKey()` 算法名错误 → HmacSHA256**

```diff
- byte[] decodedKey = Base64.getDecoder().decode(KEY);
- return new SecretKeySpec(decodedKey, "AES");
+ byte[] keyBytes = KEY.getBytes(StandardCharsets.UTF_8);
+ return new SecretKeySpec(keyBytes, "HmacSHA256");
```

原因：HS256 的底层算法是 HMAC-SHA256，不是 AES。旧代码先对 "QuanQuan" 做 Base64 解码（"QuanQuan" 不是合法 Base64 字符串），再标记为 "AES" 算法——双重错误。JJWT 0.9.x 内部忽略算法名直接用原始字节，所以旧代码能跑，但依赖库实现细节，不可靠。

### 部署影响

- `MAIL_PASSWORD` 需在部署环境中设置（`.env` 文件或 `docker-compose` 环境变量）
- 邮件模板文件 `mail.properties` 和 `message.txt` 需在 `src/main/resources/static/` 目录下（保持不变）

---

## #2 — 注册、登录、登出重构（2026-06-29）

### 修改文件

| 文件 | 改动 | 严重程度 |
|---|---|---|
| `src/main/java/com/sym/hotel/Service/RegisterService.java` | 接口签名变更 | 🔴 高 |
| `src/main/java/com/sym/hotel/Service/imp/RegisterServiceImpl.java` | 重写 | 🔴 高 |
| `src/main/java/com/sym/hotel/controller/RegisterController.java` | 参数变更 | 🔴 高 |
| `src/main/java/com/sym/hotel/Service/imp/LoginServiceImpl.java` | 重写 | 🟡 中 |
| `src/main/java/com/sym/hotel/Service/imp/GuestService.java` | 5行 | 🟢 低 |

### 一、注册流程重构

#### 1.1 验证码存储 → Redis（方法：`RegisterServiceImpl.sendCode()`）

```diff
- return MailTest.sendMail(email);  // 直接返回验证码字符串，不持久化
+ // 验证码存入 Redis，5 分钟 TTL
+ redisCache.setCacheObject("verify:code:" + email, code, 5, TimeUnit.MINUTES);
+ // 发送频率限制，60 秒
+ redisCache.setCacheObject("verify:rate:" + email, "1", 60, TimeUnit.SECONDS);
+ return new ResponseResult(200, "验证码已发送");
```

原因：旧代码把验证码作为字符串返回给前端，但 `register()` 不校验验证码——等于任何人都能跳过验证码直接注册。现在验证码存入 Redis（Key: `verify:code:{email}`，5分钟 TTL），注册时从 Redis 校验。

**用到的 Spring Data Redis 方法：** `setCacheObject(key, value, timeout, TimeUnit)` — 对应 Redis 命令 `SET key value EX timeout`

#### 1.2 注册时校验验证码（方法：`RegisterServiceImpl.register()`）

```diff
- public ResponseResult register(Guest guest) {
+ public ResponseResult register(Guest guest, String code) {
+     // 从 Redis 取验证码，比对后删除（一次性使用）
+     String storedCode = redisCache.getCacheObject("verify:code:" + email);
+     if (storedCode == null) return error("验证码已过期");
+     if (!storedCode.equals(code)) return error("验证码不正确");
+     redisCache.deleteObject(codeKey);
```

**用到的 Spring Data Redis 方法：** `getCacheObject(key)` — `GET key`；`deleteObject(key)` — `DEL key`

#### 1.3 输入校验（方法：`RegisterServiceImpl.validateGuest()`）

新增私有方法，校验用户名（2-32 字符）、密码（≥6 位）、邮箱（正则表达式 `^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$`）。

#### 1.4 注入 BCryptPasswordEncoder（方法：字段注入）

```diff
- BCryptPasswordEncoder bCryptPasswordEncoder = new BCryptPasswordEncoder();  // 每次都 new
+ @Autowired private BCryptPasswordEncoder passwordEncoder;  // 复用 SecurityConfig 中的单例 Bean
```

原因：每次 `new BCryptPasswordEncoder()` 都会重新初始化 BCrypt 的 salt 生成器。注入 Spring 管理的单例 Bean 更高效。

#### 1.5 Redis 会话加 TTL（方法：`RegisterServiceImpl.register()` 第 7 天）

```diff
- redisCache.setCacheObject("login:" + userId, guest);
+ redisCache.setCacheObject("login:" + userId, loginGuest, 7, TimeUnit.DAYS);
```

原因：旧代码的 Redis Key 永不过期。现在与 JWT 的 7 天有效期一致，JWT 到期后 Redis 也自动清理，内存不堆积。

#### 1.6 Controller 接口变更（方法：`RegisterController.register()`）

```diff
- public ResponseResult register(@RequestBody Guest guest)
+ public ResponseResult register(@RequestBody Guest guest, @RequestParam("code") String code)
```

前端调用从 `POST /user/register/set` (Body: Guest JSON) 变为 `POST /user/register/set?code=123456` (Body: Guest JSON + QueryParam code)。

#### 1.7 接口返回类型变更（方法：`RegisterController.sendVerifyCode()`）

```diff
- public String sendVerifyCode(...)   // 返回裸字符串
+ public ResponseResult sendVerifyCode(...)  // {"code":200,"msg":"验证码已发送"}
```

### 二、登录流程重构

#### 2.1 错误类型区分（方法：`LoginServiceImpl.login()`）

```diff
- } catch (Exception e) {
-     return new ResponseResult(200, "登陆失败");   // 所有错误都返回同样信息
- }
+ } catch (BadCredentialsException e) {
+     return new ResponseResult(401, "用户名或密码错误（剩余尝试 N 次）");
+ } catch (DisabledException | LockedException e) {
+     return new ResponseResult(403, "账号已被禁用或锁定");
+ } catch (Exception e) {
+     return new ResponseResult(500, "登录服务异常");
+ }
```

原因：旧代码 catch 所有 Exception 统一返回"登陆失败"——用户不知道是密码错了还是账号被封了还是服务器挂了。

#### 2.2 登录速率限制（方法：`LoginServiceImpl.login()`）

```java
// 密码错误 → 计数存入 Redis（15 分钟 TTL）
String attemptKey = "login:attempt:" + username;
Integer attempts = redisCache.getCacheObject(attemptKey);
int current = (attempts == null) ? 1 : attempts + 1;
redisCache.setCacheObject(attemptKey, current, 15, TimeUnit.MINUTES);

// 5 次错误 → 锁定 15 分钟
if (current >= 5) {
    redisCache.setCacheObject("login:lock:" + username, "locked", 15, TimeUnit.MINUTES);
}
```

**用到的 Redis 数据结构：** `login:attempt:{username}` — 失败计数器（15 分钟 TTL，每次错误刷新）；`login:lock:{username}` — 锁定标记（15 分钟 TTL）

#### 2.3 Redis 会话加 TTL（方法：`LoginServiceImpl.login()`）

```diff
- redisCache.setCacheObject("login:" + userId, loginGuest);
+ redisCache.setCacheObject("login:" + userId, loginGuest, 7, TimeUnit.DAYS);
```

#### 2.4 登出防空指针（方法：`LoginServiceImpl.logout()`）

```diff
+ if (authentication == null || authentication.getPrincipal() == null) {
+     return new ResponseResult(200, "已注销");  // 未登录用户调用 /logout 也不抛 500
+ }
```

### 三、权限硬编码修复

#### 3.1 动态权限（方法：`GuestService.loadUserByUsername()`）

```diff
- List<String> list = new ArrayList<>(Arrays.asList("test", "admin"));  // 所有用户都是 admin
+ List<String> permissions = "1".equals(guest.getRoot())
+     ? List.of("admin")
+     : List.of("guest");
```

原因：旧代码无论用户是谁都赋 `["test", "admin"]` 权限。现在根据数据库 `guest.root` 字段动态生成——`"1"`=管理员，`"0"`=住客。

### 部署影响

- 前端注册接口需增加 `code` 参数：`POST /user/register/set?code=123456`
- 前端注册接口返回格式变更：`sendVerifyCode` 从裸 String 变为 `ResponseResult`
- 前端登录接口错误码变更：密码错误返回 401 替代 200，需更新前端错误处理

---

## #3 — 项目架构整理 + 邮箱更换（2026-06-29）

### 一、后端文件架构整理

#### 修改概览

| 操作 | 文件 | 原因 |
|---|---|---|
| 🔴 删除 | `api/ApiResponse.java` | 与 `domain/ResponseResult.java` 功能重复，全项目零引用 |
| 🔴 迁移 | `Service/imp/returnClass/` → `domain/vo/` (4 个文件) | VO/DTO 类不应放在 Service 实现包内部 |
| 🟡 迁移 | `Service/imp/addData.java` → `bootstrap/DataInitializer.java` | 数据初始化不属于 Service 层，移至 bootstrap 启动包 |
| 🟢 清理 | `ManagerController.java` 未使用的 import (8个) | 去除死引用 |
| 🟢 清理 | `ManagerServiceImp.java` 未使用的 import (9个) | 去除死引用 |

#### 1.1 删除 `api/ApiResponse.java`

```diff
- src/main/java/com/sym/hotel/api/ApiResponse.java  (整个 api/ 包删除)
```

原因：`ApiResponse<T>` 与 `ResponseResult` 功能完全重叠（code + message + data 三元组），且全项目无任何文件 import 它。保留只会增加维护困惑——新人不知道该用哪个。

#### 1.2 迁移 `returnClass/` → `domain/vo/`

```diff
- src/main/java/com/sym/hotel/Service/imp/returnClass/Analyse.java
- src/main/java/com/sym/hotel/Service/imp/returnClass/ReturnRecord.java
- src/main/java/com/sym/hotel/Service/imp/returnClass/Selected.java
- src/main/java/com/sym/hotel/Service/imp/returnClass/SerAndPri.java
+ src/main/java/com/sym/hotel/domain/vo/Analyse.java
+ src/main/java/com/sym/hotel/domain/vo/ReturnRecord.java
+ src/main/java/com/sym/hotel/domain/vo/Selected.java
+ src/main/java/com/sym/hotel/domain/vo/SerAndPri.java
```

**受影响的引用文件（import 同步更新）：**
- `Service/imp/GuestService.java` — 4 个 import 从 `Service.imp.returnClass.*` → `domain.vo.*`
- `controller/GuestController.java` — 同上
- `controller/ManagerController.java` — Analyse import（后续因未使用被清理）
- `Service/imp/ManagerServiceImp.java` — Analyse import（同上）

原因：4 个类（Analyse/ReturnRecord/Selected/SerAndPri）是纯数据传输对象（DTO/VO），不应作为 Service 实现类的内部嵌套包存在。迁至 `domain/vo/` 符合 Spring Boot 分层架构标准：

```
标准分层：controller → service → mapper → pojo
跨层共享：domain (ResponseResult, LoginGuest, vo/*)
```

#### 1.3 迁移 `addData.java` → `bootstrap/DataInitializer.java`

```diff
- Service/imp/addData.java (包: com.sym.hotel.Service.imp)
+ bootstrap/DataInitializer.java (包: com.sym.hotel.bootstrap)
```

**附加改动：**
- 类名从 `addData` 改为 `DataInitializer`（Java PascalCase 命名规范）
- `GuestController.java` 中的完整限定引用 `com.sym.hotel.Service.imp.addData` → `DataInitializer`（正常 import）

原因：`addData` 是一个硬编码数据灌入工具（插入 4 种房型各 3 间测试房），不是业务 Service。放入 `bootstrap/` 包明确标注它的用途——仅开发/测试环境的数据初始化。

#### 1.4 import 清理

**ManagerController.java** — 删除 8 个未使用 import：
```diff
- import com.sym.hotel.Service.ManagerService;
- import com.sym.hotel.domain.vo.Analyse;
- import com.sym.hotel.pojo.Record;
- import java.text.DateFormat;
- import java.text.ParseException;
- import java.text.SimpleDateFormat;
- import java.util.Date;
- import java.util.List;
```

**ManagerServiceImp.java** — 删除 9 个未使用 import（同时删除了未使用的 Mapper 注入依赖引用）：
```diff
- import com.baomidou.mybatisplus.core.conditions.Wrapper;
- import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
- import com.github.yulichang.wrapper.MPJLambdaWrapper;
- import com.sym.hotel.domain.vo.Analyse;
- import com.sym.hotel.mapper.HotelMapper;
- import com.sym.hotel.mapper.RecordMapper;
- import com.sym.hotel.pojo.Hotel;
- import com.sym.hotel.pojo.Record;
- import com.sym.hotel.pojo.Room;
```

#### 1.5 最终后端架构

```
com.sym.hotel
├── HotelApplication.java              ← Spring Boot 启动类
├── bootstrap/                          ← NEW: 启动初始化
│   └── DataInitializer.java
├── config/                             ← Spring 配置
│   ├── RedisConfig.java
│   └── SecurityConfig.java
├── controller/                         ← REST 控制器
│   ├── GuestController.java
│   ├── HotelController.java
│   ├── LoginController.java
│   ├── ManagerController.java
│   └── RegisterController.java
├── domain/                             ← 领域对象（跨层共享）
│   ├── LoginGuest.java                (Spring Security UserDetails 实现)
│   ├── ResponseResult.java            (统一响应体)
│   └── vo/                            ← NEW: 视图对象/DTO
│       ├── Analyse.java
│       ├── ReturnRecord.java
│       ├── Selected.java
│       └── SerAndPri.java
├── filter/                             ← Servlet 过滤器
│   └── JwtAuthenticationTokenFilter.java
├── mapper/                             ← MyBatis-Plus Mapper 接口 (11个)
│   ├── CollectTableMapper.java
│   ├── EvaluationMapper.java
│   ├── GuestMapper.java
│   ├── HotelMapper.java
│   ├── LocationMapper.java
│   ├── ManagerMapper.java
│   ├── MessageMapper.java
│   ├── PointshopMapper.java
│   ├── RecordMapper.java
│   ├── RoomMapper.java
│   └── TypeMapper.java
├── pojo/                               ← 数据库实体类 (11个，与表一一对应)
│   ├── Collecttable.java
│   ├── Evaluation.java
│   ├── Guest.java
│   ├── Hotel.java
│   ├── Location.java
│   ├── Manager.java
│   ├── Message.java
│   ├── Pointshop.java
│   ├── Record.java
│   ├── Room.java
│   └── Type.java
├── Service/                            ← 业务逻辑层
│   ├── HotelService.java              (接口)
│   ├── LoginService.java              (接口)
│   ├── ManagerService.java            (接口)
│   ├── RegisterService.java           (接口)
│   └── imp/                           ← 实现类
│       ├── GuestService.java          (UserDetailsService + 酒店业务)
│       ├── HotelServiceImpl.java
│       ├── LoginServiceImpl.java
│       ├── ManagerServiceImp.java
│       ├── MessageService.java
│       └── RegisterServiceImpl.java
└── Util/                               ← 工具类
    ├── FastJsonRedisSerializer.java
    ├── JwtUtil.java
    ├── MailTest.java
    ├── RedisCache.java
    └── WebUtils.java
```

### 二、前端文件架构整理

#### 修改概览

| 操作 | 文件 | 原因 |
|---|---|---|
| 🔴 迁移 | `src/HotelChoosing.js` → `src/pages/HotelChoosing.js` | 首页组件放在 `src/` 根目录不规范 |
| 🔴 迁移 | `src/HotelChoosing.css` → `src/pages/HotelChoosing.css` | 随主组件一起迁移 |
| 🔴 删除 | `src/Tab.js` | 仅渲染已废弃的旧 Login 组件的死包装器 |
| 🔴 删除 | `Components/Login/Login.js` | 已被 `pages/LoginPage.js` 替代的旧类组件 |
| 🔴 删除 | `Components/Reg/Reg.js` | 已被 `pages/RegPage.js` 替代的旧类组件 |
| 🟡 迁移 | SVG 图标 → `src/assets/` | 散落在组件目录中的静态资源统一管理 |
| 🟢 更新 | 多处 import 路径 | 随文件迁移同步更新 |

#### 2.1 首页组件迁移

```diff
- src/HotelChoosing.js   (import './HotelChoosing.css')
- src/HotelChoosing.css
+ src/pages/HotelChoosing.js   (import 路径从 './Components/...' → '../Components/...')
+ src/pages/HotelChoosing.css
```

`App.js` 路由同步更新：
```diff
- import HotelChoosing from "./HotelChoosing";
+ import HotelChoosing from "./pages/HotelChoosing";
```

#### 2.2 死代码删除

| 文件 | 说明 |
|---|---|
| `Tab.js` | 仅包含 `render() { return <Login /> }` — 路由迁移后零引用 |
| `Components/Login/Login.js` | 旧版 class 组件，功能已被 `pages/LoginPage.js` 完全覆盖 |
| `Components/Reg/Reg.js` | 旧版 class 组件，功能已被 `pages/RegPage.js` 完全覆盖 |

注意：`Login.module.css` 和 `Reg.module.css` 保留不动——新页面仍引用它们。

#### 2.3 静态资源整理

```diff
- Components/Reg/眼睛_隐藏_o.svg
- Components/LocationBar/关闭.svg
+ assets/眼睛_隐藏_o.svg
+ assets/关闭.svg
```

引用路径同步更新：
- `pages/RegPage.js`: `../Components/Reg/眼睛_隐藏_o.svg` → `../assets/眼睛_隐藏_o.svg`
- `Components/LocationBar/LocationBar.js`: `./关闭.svg` → `../../assets/关闭.svg`

#### 2.4 最终前端架构

```
frontend/src/
├── api/                                ← API 层
│   ├── client.js                       (Axios 实例、Token 拦截器)
│   ├── authApi.js                      (登录/注册/登出)
│   └── hotelApi.js                     (酒店搜索/预订/评价/收藏)
├── assets/                             ← NEW: 静态资源
│   ├── 眼睛_隐藏_o.svg
│   └── 关闭.svg
├── components/                         ← 可复用 UI 组件
│   ├── Hotel/                          (酒店卡片)
│   ├── LocationBar/                    (搜索定位栏)
│   ├── Login/                          (仅保留 Login.module.css)
│   ├── Logs/                           (日志展示)
│   ├── Nav1/                           (导航栏)
│   └── Reg/                            (仅保留 Reg.module.css)
├── context/                            ← React Context 状态管理
│   └── AuthContext.js                  (全局认证状态)
├── pages/                              ← 页面级组件（对应路由）
│   ├── HotelChoosing.js               ← 首页（从 src/ 根目录迁入）
│   ├── HotelChoosing.css
│   ├── HotelDetailPage.js             (酒店详情)
│   ├── LoginPage.js                   (登录)
│   ├── OrdersPage.js                  (订单记录)
│   └── RegPage.js                     (注册)
├── App.js                              ← 路由定义 + ProtectedRoute
├── App.css                             ← 全局样式 + loading/error/empty 三态
└── index.js                            ← 入口：BrowserRouter + AuthProvider
```

### 三、发送邮箱更换

#### 修改内容

| 文件 | 旧值 | 新值 |
|---|---|---|
| `static/mail.properties` `mail.smtps.user` | `12010601@mail.sustech.edu.cn` | `12432650s@mail.sustech.edu.cn` |
| `static/message.txt` 第 1 行（发件人地址） | `12010601@mail.sustech.edu.cn` | `12432650s@mail.sustech.edu.cn` |

#### ⚠️ 发送邮件所需的其他内容

要使邮件正常发送，还需确认以下条件：

| 条件 | 说明 |
|---|---|
| **① `MAIL_PASSWORD` 环境变量** | 必须设置为 `12432650s@mail.sustech.edu.cn` 的邮箱密码或 SMTP 授权码。代码通过 `System.getenv("MAIL_PASSWORD")` 读取，未设置时会抛 `IllegalStateException` |
| **② SMTP 服务器可达** | `smtp.sustech.edu.cn` 是南科大内部 SMTP 服务器，校外网络需连接 VPN 才能访问 |
| **③ 账号 SMTP 权限** | 部分高校邮箱默认关闭 SMTP 服务，需在邮箱设置中手动开启（通常在"设置→POP3/SMTP 服务"中） |
| **④ 授权码 vs 密码** | 如果学校启用了二次验证，可能需要使用"授权码"而非登录密码。设置方式与 QQ 邮箱/Gmail 类似——在邮箱安全设置中生成专用授权码 |

### 部署影响

- **后端**：`domain/vo/` 和 `bootstrap/` 是新包，需确保 JAR 打包包含它们（Maven 默认包含所有 `src/main/java` 下的文件，无需额外配置）
- **前端**：静态资源从 `Components/` 移至 `assets/`，构建工具（webpack）自动解析 import 路径，无需额外配置
- **邮件**：切换了发件邮箱，旧环境变量 `MAIL_PASSWORD` 需更新为新邮箱的密码/授权码

### 验证结果

- ✅ `npm run build` — 前端编译通过，无错误
- ✅ `mvn compile -q` — 后端编译通过，无错误
- ✅ import 链路完整：所有跨包引用均已同步更新

---

## #4 — 删除邮箱验证 + 前端界面中文化与字体统一（2026-06-29）

### 一、删除邮箱验证码流程

#### 修改概览

| 文件 | 改动 | 说明 |
|---|---|---|
| `Service/RegisterService.java` | 接口简化 | 删除 `sendCode()`，`register()` 不再需要 `code` 参数 |
| `Service/imp/RegisterServiceImpl.java` | 重写 `register()` | 删除全部验证码逻辑（sendCode、Redis 验证码存取、频率限制），注册直接入库 |
| `controller/RegisterController.java` | 精简 | 删除 `/user/register/verify` 端点，`/user/register/set` 不再接收 `code` 参数 |
| `frontend/src/api/authApi.js` | 精简 | 删除 `sendVerifyCode()`，`register()` 不再传 `code` |
| `frontend/src/pages/RegPage.js` | 重写 | 删除验证码输入框、发送按钮、倒计时定时器，表单从 6 行缩减为 4 行 |

#### 1.1 后端改动详解

**RegisterService.java** — 接口删除 `sendCode`，`register` 签名的 `code` 参数移除：
```diff
- ResponseResult sendCode(String email) throws MessagingException, IOException;
- ResponseResult register(Guest guest, String code);
+ ResponseResult register(Guest guest);
```

**RegisterServiceImpl.java** — 删除约 30 行验证码相关代码：
- 删除 `sendCode()` 方法（含 Redis key `verify:code:{email}` 和 `verify:rate:{email}` 逻辑）
- `register()` 中删除验证码校验步骤（Redis GET + 比对 + DELETE）
- 保留：输入校验（用户名 2-32、密码 ≥6、邮箱正则）、用户名/邮箱唯一性检查、密码加密、自动登录

**RegisterController.java** — 删除整个发送验证码端点：
```diff
- @PostMapping("/user/register/verify")
- public ResponseResult sendVerifyCode(@RequestParam("email") String email) { ... }
```

`/user/register/set` 接口变更：
```diff
- POST /user/register/set  Body: Guest JSON + ?code=123456
+ POST /user/register/set  Body: Guest JSON（无需 code）
```

#### 1.2 前端改动详解

**authApi.js** — 删除 `sendVerifyCode` 函数，`register` 简化为：
```diff
- export const register = (guestData, code) =>
-   client.post('/user/register/set', guestData, { params: { code } });
+ export const register = (guestData) =>
+   client.post('/user/register/set', guestData);
```

**RegPage.js** — 删除以下内容：
- `verifyCode` state、`success` state、`codeTimer` state
- `handleSendCode` 函数（含 60s 倒计时 setInterval）
- 验证码输入框 UI（整行 `<tr>`）
- 发送按钮 UI（`<div className={styles.sendBtnBox}>` 整块）
- `sendVerifyCode` import

### 二、前端界面中文化

#### 登录页 [LoginPage.js](frontend/src/pages/LoginPage.js)

| 位置 | 旧文本 (英文) | 新文本 (中文) |
|---|---|---|
| 标题 | `Log in` | `登录` |
| 用户名字段标签 | `name:` | `用户名：` |
| 用户名占位符 | `phone number or email` | `请输入用户名` |
| 密码字段标签 | `password:` | `密码：` |
| 密码占位符 | `password` | `请输入密码` |
| 提交按钮 | `submit` | `登录` |
| 重置按钮 | `reset` | `重置` |
| 忘记密码 | `forget your password?` | `忘记密码？` |
| 广告语 1 | `-enjoy free Wi-Fi!` | `- 免费 Wi-Fi！` |
| 广告语 2 | `-more present!` | `- 更多好礼！` |
| 广告语 3 | `-Irregular discount!` | `- 不定期折扣！` |
| 广告语 4 | `-for more benefits, join now!` | `- 更多福利，立即加入！` |
| 注册入口 | `Join us!` | `立即注册` |

#### 注册页 [RegPage.js](frontend/src/pages/RegPage.js)

| 位置 | 旧文本 | 新文本 |
|---|---|---|
| 邮箱占位符 | `email@example.com` | `请输入邮箱地址` |
| 密码标签 | `Password` | `密码` |
| 重置按钮 | `reset` | `重置` |
| 注册按钮 | `join` | `注册` |
| 取消按钮 | `cancel` | `返回登录` |

#### 酒店详情页 [HotelDetailPage.js](frontend/src/pages/HotelDetailPage.js)

| 位置 | 旧文本 | 新文本 |
|---|---|---|
| "服务"标签 | `服务:` | `服务：` |
| 入住时间标签 | `入住时间:` | `入住时间：` |
| 房间号标签 | `房间号:` | `房间号：` |
| 住客标签 | `住客 #` | `住客编号：` |

#### 订单页 [OrdersPage.js](frontend/src/pages/OrdersPage.js)

| 位置 | 旧文本 | 新文本 |
|---|---|---|
| 订单号标签 | `订单号:` | `订单号：` |
| 入住标签 | `入住:` | `入住：` |
| 退房标签 | `退房:` | `退房：` |
| 价格标签 | `价格:` | `价格：` |

### 三、字体大小统一

**统一规则**：全站最小字体 ≥ 1.5vh（原来存在多处 `1vh` 的不可读字体）。

| CSS 文件 | 选择器 | 旧值 | 新值 | 影响范围 |
|---|---|---|---|---|
| `Login.module.css` | `.inputText1, .inputText2` | `1vh` | `1.5vh` | 登录输入框文字 |
| `Login.module.css` | `.forgetNotice` | `1vh` | `1.5vh` | "忘记密码"链接 |
| `Reg.module.css` | `.noticeInfo, .noticeInfo1` | `1vh` | `1.5vh` | 注册表单字段标签 |
| `LocationBar.module.css` | `.destInfo1, .lodgingInfo1, .roomInfo1` | `1vh` | `1.5vh` | 搜索栏标签（目的地/住宿日期/客房） |
| `Hotel.module.css` | `.hotelIntro` | `1vh` | `1.5vh` | 酒店简介/房型数量信息 |

**最终字体层级**：
| 层级 | 字号 | 用途 |
|---|---|---|
| 页面标题 | 3vh | "我的订单"、"酒店 #1 详情" |
| 区块标题 | 2.5vh | 房型名称、住客评价 |
| 正文/按钮 | 2vh | 卡片文字、操作按钮 |
| 次要信息 | 1.8vh | 描述文字 |
| 辅助标签 | 1.5vh | 表单标签、提示文字、元信息 |

### 部署影响

- **后端 API 变更**：`POST /user/register/verify` 接口已删除，`POST /user/register/set` 不再需要 `code` 参数
- **前端**：注册表单不再有验证码步骤，用户填写用户名+邮箱+密码即可直接注册
- **Redis 清理**：不再使用 `verify:code:{email}` 和 `verify:rate:{email}` 两个 key
- **环境变量**：`MAIL_PASSWORD` 不再必需（注册流程不再发送验证码邮件）

### 验证结果

- ✅ `npm run build` — 前端编译通过
- ✅ `mvn compile -q` — 后端编译通过
- ✅ 所有页面中英文统一为中文
- ✅ 全站字体不小于 1.5vh
