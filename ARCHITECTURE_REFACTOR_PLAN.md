# 酒店管理系统结构整合与架构优化建议

## 一、已完成的结构整合

### 1. 后端目录浅层化

已将原先命名不统一、层级偏深的包整理为更清晰的小写目录：

```text
src/main/java/com/sym/hotel
├── bootstrap
├── common
├── config
├── controller
├── filter
├── mapper
├── entity
├── service
│   └── impl
├── util
└── vo
```

已完成迁移：

| 原目录 | 新目录 | 说明 |
|---|---|---|
| `domain/LoginGuest.java` | `common/LoginGuest.java` | 登录上下文对象 |
| `domain/ResponseResult.java` | `common/ResponseResult.java` | 通用响应对象 |
| `domain/vo/*` | `vo/*` | 页面返回视图对象 |
| `Service/*` | `service/*` | Java 包名统一小写 |
| `Service/imp/*` | `service/impl/*` | 实现类目录统一为 `impl` |
| `Util/*` | `util/*` | 工具包统一小写 |
| `pojo/*` | `entity/*` | 数据库实体对象命名更清晰 |

### 2. 前端目录命名统一

已将 React 组件目录从大写改为社区常见的小写形式：

```text
frontend/src
├── api
├── assets
├── components
├── context
└── pages
```

已完成迁移：

| 原目录 | 新目录 | 说明 |
|---|---|---|
| `frontend/src/Components` | `frontend/src/components` | 组件目录统一小写 |

相关页面中的 import 路径已同步改为 `../components/...`。

## 二、关于 `src/main/java/com/sym/hotel` 是否能继续压缩

从文件系统角度，确实可以把：

```text
src/main/java/com/sym/hotel
```

压缩成：

```text
src/main/java/hotel
```

并把 Java 包名从 `com.sym.hotel` 改成 `hotel`。

但不建议这么做，原因如下：

1. `src/main/java` 是 Maven/Spring Boot 的标准源码根目录，不建议去掉。
2. `com/sym/hotel` 对应 Java 包名 `com.sym.hotel`，这是 Java 生态常见的反域名命名规范。
3. Spring Boot 默认会从启动类所在包向下扫描 Bean。当前启动类在 `com.sym.hotel` 下，Controller、Service、Mapper 等都能被稳定扫描。
4. 如果改成单层 `hotel` 包，需要同步修改所有 Java 文件 package、import、MyBatis Mapper 扫描路径、测试包路径和潜在配置，收益很小，风险较高。

因此，本项目更推荐保留：

```text
src/main/java/com/sym/hotel
```

但把它下面的业务目录保持浅层、清晰，也就是当前这种结构。这样既符合 Java/Spring Boot 规范，也不会让业务目录继续变深。

如果只是为了阅读更方便，可以在 IDE 中开启 `Compact Middle Packages`，会显示成 `com.sym.hotel.controller` 这样的紧凑结构，不需要改真实目录。

## 三、对象存储如何接入文件上传

当前评价图片上传使用的是：

- Spring MVC `MultipartFile`
- 本地上传目录
- Spring MVC `ResourceHandler`
- Nginx 静态资源代理

课程项目或本地演示可以继续使用这种方式。生产环境更推荐改成对象存储，例如 MinIO、阿里云 OSS、腾讯云 COS、AWS S3。

### 推荐流程

```text
前端选择图片
  ↓
POST /upload，使用 multipart/form-data
  ↓
后端接收 MultipartFile
  ↓
后端上传到对象存储 Bucket
  ↓
对象存储返回 object key 或访问 URL
  ↓
数据库只保存图片 URL / object key
  ↓
前端通过 URL 异步加载图片
```

### 后端代码形态

建议新增独立服务：

```text
service/FileStorageService.java
service/impl/MinioFileStorageService.java
```

接口示例：

```java
public interface FileStorageService {
    String upload(MultipartFile file, String folder);
    void delete(String objectKey);
}
```

评价业务不直接关心文件写在哪里，只调用：

```java
String imageUrl = fileStorageService.upload(picture, "reviews");
```

这样以后从本地磁盘切到 MinIO/OSS/S3 时，不需要改评价、酒店、用户等业务代码。

### MinIO 常见依赖

如果用 MinIO，可以在 `pom.xml` 加：

```xml
<dependency>
    <groupId>io.minio</groupId>
    <artifactId>minio</artifactId>
    <version>8.5.17</version>
</dependency>
```

配置项建议放到 `application.yml`：

```yaml
storage:
  endpoint: http://minio:9000
  access-key: minioadmin
  secret-key: minioadmin
  bucket: hotel
  public-base-url: http://localhost:9000/hotel
```

### 数据库存储建议

数据库不要保存二进制图片内容，只保存：

```text
review_picture_url
hotel_cover_url
user_avatar_url
```

或保存对象 Key：

```text
reviews/2026/07/xxx.jpg
```

如果对象存储桶是私有的，后端可以生成临时签名 URL；如果是课程展示，可以先用公共读 Bucket 或 Nginx 代理。

## 四、继续推荐的架构优化

### 1. 保持 Controller 薄层

Controller 只负责参数接收、简单校验和调用 Service。复杂业务应放在 Service：

- 订单创建
- 支付扣款
- 积分增加
- 评价上传
- 管理员申领酒店
- 酒店摘要聚合

### 2. 引入 DTO / VO / Entity 分层

建议逐步拆分为：

```text
entity：数据库表映射对象
dto：前端传入请求对象
vo：后端返回展示对象
```

当前已将原 `pojo` 迁移为 `entity`，后续可以在此基础上继续新增 `dto`，避免直接用实体类接收复杂前端请求。

### 3. 酒店搜索继续使用聚合接口

当前已经通过酒店摘要接口降低前端 N+1 HTTP 请求。后续还可以继续优化：

- SQL 层直接聚合最低价格
- SQL 层统计可订房型数量
- 热门城市结果加入 Redis 缓存
- 图片 URL 在前端使用 `loading="lazy"` 异步懒加载

### 4. 管理端功能模块独立

管理员功能后续建议单独拆成：

```text
controller/AdminHotelController.java
service/AdminHotelService.java
```

这样普通住客接口和管理员接口边界更清晰，也方便后续做权限控制。

### 5. 前端 API 按业务拆分

当前 API 可以继续按领域拆成：

```text
api/hotelApi.js
api/orderApi.js
api/reviewApi.js
api/adminApi.js
api/accountApi.js
```

这样页面只引用自己需要的业务 API，后续维护成本更低。

## 五、建议暂缓的大改动

暂不建议把根包 `com.sym.hotel` 改成单层 `hotel`。

如果一定要做，应作为独立任务处理，并完整验证：

1. 修改所有 Java package。
2. 修改所有 import。
3. 修改测试包。
4. 检查 Spring Boot 扫描范围。
5. 检查 MyBatis Mapper 扫描范围。
6. 执行 `mvn test` 和完整 Docker 重建。

这类改动对业务功能没有直接收益，主要是视觉层面的目录变短，因此优先级低于接口、性能和业务稳定性优化。
