package main

import (
	"errors"
	"log"
	"os"

	"filetransfer/internal/api"
	"filetransfer/internal/store"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Fatal("无法读取 .env 配置")
	}

	db, err := store.DatabaseConnect()
	if err != nil {
		log.Fatalf("数据库连接失败: %v", err)
	}
	defer db.Close()

	engine := gin.Default()
	api.AddGroup(engine, db)

	host := os.Getenv("HTTP_HOST")
	port := os.Getenv("HTTP_PORT")
	HOST := host + ":" + port

	if err := engine.Run(HOST); err != nil {
		log.Fatal(err)
	}
}
