package store

import (
	"database/sql"
	_ "github.com/lib/pq"
	"net"
	"net/url"
	"os"
)

func DatabaseConnect()(*sql.DB, error) {

	//创建连接池
	host := os.Getenv("DB_HOST")
	user := os.Getenv("DB_USER")
	password := os.Getenv("DB_PASSWORD")
	database := os.Getenv("DB_DATABASE")
	sslmode := os.Getenv("DB_SSLMODE")
	if sslmode == "" {
		sslmode = os.Getenv("DB_SSLMOD")
	}
	port := os.Getenv("DB_PORT")
	dbUrl := url.URL{
		Scheme: "postgres",
		User:   url.UserPassword(user, password),
		Host:   net.JoinHostPort(host, port),
		Path:   "/" + database,
	}

	search := dbUrl.Query()
	if sslmode != "" {
		search.Set("sslmode", sslmode)
	}
	dbUrl.RawQuery = search.Encode()

	db, err := sql.Open("postgres", dbUrl.String())
	if err != nil {
		return nil, err
	}

	//检查是否连接成功
	if err := db.Ping(); err != nil {
		db.Close()
		return nil, err
	}

	return db, nil
}
