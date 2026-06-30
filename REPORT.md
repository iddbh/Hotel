# 酒店管理系统认证与用户中心功能报告

## 本次完善内容

- 完善注册/登录后的状态维持：前端保存 JWT，`AuthContext` 启动时通过 `/user/me` 拉取当前用户资料，避免只依赖本地 token 判断登录状态。
- 新增用户中心页面：登录后导航栏将“登录或注册”替换为用户名/“个人中心”，进入后可查看用户编号、余额、积分、角色、邮箱和偏好信息。
- 新增用户资料维护：支持编辑邮箱、MBTI、城市偏好、房型偏好。
- 扩展住客数据模型：`guest` 表新增 `mbti`、`city_preference`、`room_type_preference` 字段，并提供 `migration-add-guest-profile.sql` 迁移脚本。

## 使用的中间件与 Spring Boot 方法

- Spring Security：通过 `SecurityConfig` 配置无状态认证，使用 `SessionCreationPolicy.STATELESS` 禁用服务端 Session；登录、注册接口允许匿名访问，其余 `/user/me`、`/user/profile`、`/user/logout` 需要认证。
- JWT 过滤器：`JwtAuthenticationTokenFilter` 继承 `OncePerRequestFilter`，每次请求从 `Token` 请求头读取 JWT，解析用户 id 后恢复登录态。
- Redis：使用 `RedisTemplate` 封装的 `RedisCache` 保存 `login:{userId}` 登录会话，登录和注册后写入 7 天 TTL，注销时删除。
- Spring Security 上下文：后端通过 `SecurityContextHolder.getContext().getAuthentication()` 获取当前登录用户，再读取 `LoginGuest` 中的 `Guest` 信息。
- BCrypt：注册时使用 `BCryptPasswordEncoder` 加密用户密码，登录认证交给 `AuthenticationManager`。
- MyBatis-Plus：使用 `GuestMapper.selectById` 查询用户资料，使用 `LambdaUpdateWrapper` 安全更新邮箱、MBTI、城市偏好和房型偏好。
- Spring MVC：使用 `@GetMapping("/user/me")` 返回当前用户资料，使用 `@PutMapping("/user/profile")` 更新资料，使用 `@RequestBody` 接收 JSON 数据。

## 主要接口

- `POST /user/login`：用户名密码登录，返回 JWT 和角色。
- `POST /user/register/set`：注册住客，注册成功后自动登录。
- `GET /user/me`：根据 JWT 获取当前用户资料。
- `PUT /user/profile`：更新当前用户邮箱、MBTI、城市偏好、房型偏好。
- `POST /user/logout`：删除 Redis 登录会话并退出登录。

## 评价系统补充

- 重新启用原有评价接口：继续使用 `POST /guest/evaluate` 写入评价，使用 `POST /guest/showEvaluation` 在酒店详情页读取评价列表。
- 新增评价图片上传：后端使用 Spring MVC 内置 `MultipartFile` 接收 `multipart/form-data` 图片文件，限制图片类型与 3MB 大小，并以 UUID 文件名保存到 `uploads/evaluations`。
- 静态资源访问：新增 `WebMvcConfigurer#addResourceHandlers`，把 `/uploads/**` 映射到本地上传目录；前端 Nginx 同步代理 `/uploads/` 到 Spring Boot，保证 Docker 环境能显示评价图片。
- 前端评价状态：酒店详情页根据当前用户该酒店订单时间，在评价区域用不同颜色标注 `未预订`、`入住前`、`入住时`、`入住后`，并支持按预订记录提交文字、评分、图片和可选视频链接。
