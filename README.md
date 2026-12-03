# filetransfer

[接口文档和 JSON 数据结构](API.md)

## 启动前端页面
在 public 文件夹下执行 npm run dev 命令
## package-lock.json
package-lock.json 是 npm 自动生成的依赖锁定文件。下载和安装依赖的命令是 npm ci，它会按锁文件里的版本把依赖装到 node_modules/。

## package.json
package.json 是前端项目的配置文件。它告诉d npm 这个项目叫什么、需要装哪些包，以及有哪些命令可以运行。

## vite.config.js
配置 Vite 开发代理，将 /api 转发到 Go 后端

## .env.example
环境配置模板

## go.mod/go.sum
go.mod是该项目需要直接导入的包，go.sum包含校验码验证包是否完成/正确

```
go mod edit -mouble=filetransfer //将 go.mod 里的模块声明添加或改成 module filetransfer
GOPROXY=https://goproxy.cn go mod tidy //生成 go.mod 需要包及其依赖包，生成相应的 go.sum，使用代理能避免网络问题
```

## _test.go
测试文件

```
go test -v -run 函数名 所在文件夹路径
-v 会输出的更详细点，还会输出日志
```

## postgres.go
连接数据库，可以用资源地址 url 建立连接
postgresql://用户名:密码@主机:端口/数据库名?参数1=值1&参数2=值2

## .env
数据库账号要写有访问和修改权限的那个，不然不能对数据库进行操作，或者赋予普通用户访问和修改的权限
JWT_SECRET 可以用 openssl rand -hex 32 命令生成