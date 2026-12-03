# FileTransfer 接口文档

开发时，前端通过 Vite 的 `/api` 代理调用 Go 服务。前端向 Go 发送的请求体使用 UTF-8 JSON，请求头为 `Content-Type: application/json`。

## 登录

`POST /api/v1/auth/login`

请求体示例（示例密码）：

```json
{
  "username": "demo",
  "password": "example-password"
}
```

| 字段 | JSON 类型 | 必填 | 含义 |
| --- | --- | --- | --- |
| `username` | string | 是 | 登录用户名 |
| `password` | string | 是 | 用户输入的密码 |

Go 请求结构体为 `User`，两个字段分别是 `Username string` 和 `Password string`，对应 JSON 键 `username` 和 `password`。服务端校验两个字段是否为空。旧调用方也可用表单格式提交同名字段。

| HTTP 状态 | 响应体 | 触发条件 |
| --- | --- | --- |
| 400 | `{"error":"请求体 JSON 格式错误"}` | JSON 无法解析或字段类型错误 |
| 400 | `{"error":"密码或用户名为空"}` | 字段缺失、为 null 或为空字符串 |
| 400 | `{"error":"密码或用户名错误"}` | 当前登录代码的数据库查询或扫描返回错误 |
| 200 | 空 | 当前登录代码执行到末尾 |

前端读取响应体。若 `error` 是非空字符串，就直接显示这段文字。成功响应的前端数据结构为 `{"ok":true}`，可附加字符串字段 `message`。当前 Go 处理器尚未返回这个成功 JSON，空响应会显示「登录服务未返回有效结果」。

## 注册

`POST /api/v1/auth/register`

注册表单发送与登录相同的 JSON，包含字符串字段 `username` 和 `password`。注册表单会检查用户名和密码是否为空。密码须为 6～72 字节，且包含大写英文字母、小写英文字母和数字。 确认密码需要与密码一致，仅在浏览器校验。

前端直接显示响应中的 `error`。成功响应约定为 `{"ok":true}`，可附加字符串字段 `message`。当前 Go 注册处理器为空，返回空响应体时页面会显示「注册服务未返回有效结果」。

## 其他页面功能

HTTP 下载由浏览器直接访问目标链接，磁力链接交给本机客户端，下载记录保存在浏览器本地。这些操作没有向 FileTransfer 后端提交请求体。

