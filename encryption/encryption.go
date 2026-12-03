package encryption

import(
	"golang.org/x/crypto/bcrypt"
	"database/sql"
)

func Encryp(secret string) (string, error){
	hash, err:= bcrypt.GenerateFromPassword([]byte(secret), bcrypt.DefaultCost)
	return string(hash), err
}

func LoginStatus(username string, secret string, db *sql.DB) error{
	sqlCod := "select password_hash from users where username = $1"
	var password_hash string
	err := db.QueryRow(sqlCod, username).Scan(&password_hash)
	if err != nil{
		return err
	}
	err = bcrypt.CompareHashAndPassword([]byte(password_hash), []byte(secret))
	return err
}