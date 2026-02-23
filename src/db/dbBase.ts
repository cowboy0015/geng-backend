import mysql from 'mysql2'
require("dotenv").config("../.env");

export class DbBase {
  connection = null
  query = null
  constructor() {
    this.initDb()
  }

  initDb() {
    try {
      //创建一个connection
      const connection = mysql.createConnection({
        host: '127.0.0.1',
        user: process.env.MYSQL_USER!,
        password: process.env.MYSQL_PASSWORD!,
        port: 3306,
        database: 'geng'
      });
      console.log(`mysql database connected`);
      this.connection = connection
      this.query = (sql: string, params?: any[]) => {
        return new Promise((resolve, reject) => {
          this.connection.query(sql, params, (err, results) => {
            if (err) reject(err)
            else resolve(results)
          })
        })
      }

    } catch (e) {
      console.error(`mysql database connection error: ${e}`);
    }
  }
}

export default new DbBase()