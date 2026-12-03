package api

import (
	"database/sql"
	"github.com/gin-gonic/gin"
	// "log"
)

func RootMiddleWare(r *gin.RouterGroup){
	r.Use(func(c *gin.Context){
		JWTVerifyMiddle(c)
	})
}

func AddGroup(engine *gin.Engine, db *sql.DB) {
	Auth(engine, db)
}

func Auth(engine *gin.Engine, db *sql.DB) {
	r := engine.Group("/api/v1/auth")

	r.POST("/login", func(c *gin.Context) {
		Login(c, db)
	})

	r.POST("/register", func(c *gin.Context) {
		Register(c, db)
	})
}
