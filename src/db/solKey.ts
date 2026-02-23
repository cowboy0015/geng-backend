import dbBase from './dbBase';

class SolKey {
  query = null
  constructor() {
    this.init()
  }

  init() {
    this.query = dbBase.query
  }

  async getKey() {
    try {
      // 查询第一条 status = 0 的数据
      const selectSql = `SELECT * FROM sol_key WHERE status = 0 LIMIT 1`;
      const results: any = await this.query(selectSql);

      if (results.length === 0) {
        // 没有符合条件的数据
        return { token: '', key: '', status: -1 };
      }
      const row = results[0];
      // 更新这条数据的 status = 1
      const updateSql = `UPDATE sol_key SET status = 1 WHERE token = ?`;
      await this.query(updateSql, [row.token]);

      // 返回原始数据（status 已更新）
      return { ...row, status: 1 };
    } catch(error) {
      console.log(error)
      return null
    }
  }
  async getKeyByMint(mint: string) {
    try {
      const querySql = `select * from sol_key where token=? limit 1`;
      const results = await this.query(querySql, [mint])

      return results[0]
    } catch(error) {
      console.log(error)
      return null
    }
  }
  async delKeyByMint(mint: string) {
    try {
      const querySql = `select * from sol_key where token=? limit 1`;
      const results = await this.query(querySql, [mint])
      if (results.length === 0) {
        // 没有找到记录
        return null;
      }
      // 2. 删除
      const deleteSql = `DELETE FROM sol_key WHERE token=?`;
      await this.query(deleteSql, [mint]);
      // 返回被删除的那条记录
      return { mint };
    } catch(error) {
      console.log(error)
      return null
    }
  }
}

export default new SolKey()