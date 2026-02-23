"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DbBase = void 0;
const mysql2_1 = __importDefault(require("mysql2"));
require("dotenv").config("../.env");
class DbBase {
    constructor() {
        this.connection = null;
        this.query = null;
        this.initDb();
    }
    initDb() {
        try {
            //创建一个connection
            const connection = mysql2_1.default.createConnection({
                host: '127.0.0.1',
                user: process.env.MYSQL_USER,
                password: process.env.MYSQL_PASSWORD,
                port: 3306,
                database: 'geng'
            });
            console.log(`mysql database connected`);
            this.connection = connection;
            this.query = (sql, params) => {
                return new Promise((resolve, reject) => {
                    this.connection.query(sql, params, (err, results) => {
                        if (err)
                            reject(err);
                        else
                            resolve(results);
                    });
                });
            };
        }
        catch (e) {
            console.error(`mysql database connection error: ${e}`);
        }
    }
}
exports.DbBase = DbBase;
exports.default = new DbBase();
//# sourceMappingURL=dbBase.js.map