package api

import (
	"database/sql"
	"filetransfer/encryption"
	"net/http"
	"regexp"
	"time"
	"github.com/gin-gonic/gin"
	// "log"
)

// 使用JSON解码的字段首字母大写
type User struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func UserExits(username string, db *sql.DB) (bool, error) {
	sqlCod := "select count(*) from users where username = $1"
	var id int
	err := db.QueryRow(sqlCod, username).Scan(&id)
	return (id > 0), err
}



func Login(cx *gin.Context, db *sql.DB) {
	var request User
	if err := cx.ShouldBindJSON(&request); err != nil {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码格式错误"})
		return
	}

	if len(request.Username) == 0 || len(request.Password) == 0 {
		//400参数缺少错误
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码或用户名为空"})
		return
	}

	err := encryption.LoginStatus(request.Username, request.Password, db)
	if err != nil {
		cx.JSON(http.StatusUnauthorized, gin.H{"error": "密码或用户名错误"})
		return
	}

	Jwt, err := JwtCookie(cx, request.Username)
	if err != nil {
		cx.JSON(http.StatusInternalServerError, gin.H{"error": "注册失败，请稍后重试"})
		return
	}
	
	cx.SetCookie("access_token", Jwt, 24*60*60, "/", "", true, true)
	cx.JSON(http.StatusOK, gin.H{"message": "登录成功"})
}


func Register(cx *gin.Context, db *sql.DB) {
	var register User
	if err := cx.ShouldBindJSON(&register); err != nil {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "响应错误"})
		return
	}

	if len(register.Username) < 3 {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "用户名长度不能小于3"})
		return
	}

	exits, err := UserExits(register.Username, db)

	if err != nil {
		cx.JSON(http.StatusInternalServerError, gin.H{"error": "注册失败，请稍后重试"})
		return
	}

	if exits {
		cx.JSON(http.StatusConflict, gin.H{"error": "用户名已存在"})
		return
	}

	if len(register.Password) < 6 {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码长度不能小于6"})
		return
	}

	if len(register.Password) > 72 {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码长度超出限制"})
		return
	}

	ok := true 
	for _, val := range ([]byte)(register.Password){
		if val < 0x21 || val > 0x7E {
			ok = false
			break
		}
	}
	
	if !ok {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码包含特殊字符"})
		return
	}

	pattern1 := regexp.MustCompile(`[A-Z]`)
	pattern2 := regexp.MustCompile(`[a-z]`)
	pattern3 := regexp.MustCompile(`[0-9]`)
	ok = (pattern1.MatchString(register.Password) && pattern2.MatchString(register.Password) && pattern3.MatchString(register.Password))

	if !ok {
		cx.JSON(http.StatusBadRequest, gin.H{"error": "密码需要包含大小写英文字母和数字"})
		return
	}

	hash, err := encryption.Encryp(register.Password)
	if err != nil {
		cx.JSON(http.StatusInternalServerError, gin.H{"error": "注册失败，请稍后重试"})
		return
	}

	sqlCod := "insert into users (username, password_hash, created_at) values ($1, $2, $3)"
	_, err = db.Exec(sqlCod, register.Username, hash, time.Now())

	if err != nil {
		cx.JSON(http.StatusInternalServerError, gin.H{"error": "注册失败，请稍后重试"})
		return
	}

	cx.JSON(http.StatusCreated, gin.H{"message": "注册成功"})
}
