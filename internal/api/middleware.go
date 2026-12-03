package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type JwtHeader struct{
	Alg string `json:"alg"`
	Typ string `json:"typ"`
}

type JwtPayload struct{
	Sub string`json:"sub"`
	StartTime time.Time `json:startTime`
	EndtTime int64 `json:endTime`
}

func (header *JwtHeader)JwtHeaderNew(){
	header.Alg = "HS256"
	header.Typ = "JWT"
}

func (payload *JwtPayload)JwtPayloadNew(username string){
	payload.Sub = username
	payload.EndtTime = payload.StartTime.Add(24 * time.Hour).Unix()
}

func JwtCookie(cx *gin.Context, username string) (string, error){
	var header JwtHeader
	var payload JwtPayload
	var secret string
	var Jwt string
	header.JwtHeaderNew()
	payload.JwtPayloadNew(username)

	newHeader, err := json.Marshal(header)
	if err != nil {
		return "", err
	}
	
	newPayload, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}
	
	secret = os.Getenv("JWT_SECERT")
	encode := base64.RawURLEncoding.EncodeToString
	signingInput := encode(newHeader) + "." + encode(newPayload)

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(signingInput))
	signature := encode(mac.Sum(nil))

	Jwt = signingInput + "." + signature
	return Jwt, nil
}

func JWTVerifyMiddle(cx *gin.Context) {
	secret := []byte(os.Getenv("JWT_SECRET"))
	if len(secret) < 32 {
		cx.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
			"error": "服务端 JWT 配置错误",
		})
		return
	}

	unauthorized := func() {
		cx.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
			"error": "登录无效或已过期",
		})
	}

	token, err := cx.Cookie("access_token")
	if err != nil {
		unauthorized()
		return
	}

	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		unauthorized()
		return
	}

	decode := base64.RawURLEncoding.Strict().DecodeString

	signature, err := decode(parts[2])
	if err != nil {
		unauthorized()
		return
	}

	// 用收到的原始 header.payload 重新计算签名。
	mac := hmac.New(sha256.New, secret)
	mac.Write([]byte(parts[0] + "." + parts[1]))
	if !hmac.Equal(mac.Sum(nil), signature) {
		unauthorized()
		return
	}

	var header JwtHeader
	headerJSON, err := decode(parts[0])
	if err != nil || json.Unmarshal(headerJSON, &header) != nil || header.Alg != "HS256" {
		unauthorized()
		return
	}

	var payload JwtPayload
	payloadJSON, err := decode(parts[1])
	if err != nil || json.Unmarshal(payloadJSON, &payload) != nil ||
		payload.Sub == "" || payload.EndtTime <= time.Now().Unix() {
		unauthorized()
		return
	}

	cx.Set("username", payload.Sub)
	cx.Next()
}