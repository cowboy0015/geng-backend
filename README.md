# Pump.fun Backend

pm2 start server.dev.js \
  --name geng-be \
  -o ./logs/geng-be-output.log \
  -e ./logs/geng-be-error.log \
  --cron "*/30 * * * *" 

pm2 start server.js \
  --name geng-be \
  -o ./logs/geng-be-output.log \
  -e ./logs/geng-be-error.log \
  --cron "*/30 * * * *" 

## Run tests

### Prepare local MongoDb

1. The local MongoDb is run via docker-compose with secrets. You need to create two files:

- mongo-docker/db_root_username.txt
- mongo-docker/db_root_password.txt

you can choose whatever username and password for your local MongoDb.

2. Start MongoDb

You can start MongoDb locally via Docker: `docker-compose -f mongo-docker/docker-compose.yml up -d`

3. Setup local Mongo URI env

The Mongo URI for connection is fairly simple. It looks like this: `mongodb://<username>:<password>@localhost:27017/`

### Start your local Solana chain

You will need to setup your Solana test validator yourself along with your deployed program.

### Run API tests

```bash
# run all tests
yarn test

# Run a single test
yarn test -t "test-create-a-new-coin"
```

devnet: Fc7cCg5zMKTf5iRHPjpT9uaePB5QKHCLfT2uuErhToCs

mainnet: 9WxPawtoh2g9Dw3ChqNHSoJTAx86WVfnBmTtdhh6D6AC

curl http://127.0.0.1:2223/coin/67e416ff429e7b63e2e66f67
curl http://127.0.0.1:2223/feedback/coin/67f4e6d58dc5d7047846a4b7


# 启动MongoDB服务
sudo systemctl start mongod

# 设置开机自启
sudo systemctl enable mongod

# 查看状态
sudo systemctl status mongod

# 停止服务
sudo systemctl stop mongod


mongosh

show collections

db.messages.find().pretty()
db.messages.deleteMany({})
// 清空集合中的所有文档，但保留集合本身和索引
db.coins.deleteMany({})
db.coins.deleteOne({token: '6A66pd7QQCaL9jd8krem4S2EE4p5vPi629hPpFG6geng'})
db.coins.findOne({token: 'EKY5KC1SUxdRYsDiGbZFc1DwTw9nxnBkYVPhMZJMgeng'})
db.coins.find().pretty()
db.users.find().pretty()
db.coinstatuses.find().pretty()
db.processedevents.find().pretty()
db.processedevents.findOne({signature: '2TSdSpX7yMfB6AVdzek7DX5DBhJfQkNUceVUrwdNazr48yGWjxBmSa1F1t4m1nbtDt7bKYBkxZTrRJ9zAuaydfGE'})
db.processedevents.deleteOne().pretty()
db.recoverstates.find().pretty()
db.coinstatuses.findOne({coinId: ObjectId('6980c5c8630561176ccaaf9f')})
db.processedevents.deleteOne({signature: '2TSdSpX7yMfB6AVdzek7DX5DBhJfQkNUceVUrwdNazr48yGWjxBmSa1F1t4m1nbtDt7bKYBkxZTrRJ9zAuaydfGE'})

db.coins.deleteOne({ token: '5YMmunzNHQXWKyJ1jriA2UviVBVkSLtLnV8jagPhgeng' })

db.users.updateOne(
  { name: "7hJJQW" }, 
  { $set: { avatar: "https://gateway.pinata.cloud/ipfs/QmSVe5xaXpWJnRp31VZG1oqBHmgRnWZMJ3eM4i96JgGdqN" } }
)

mongoexport --uri="mongodb://127.0.0.1:27017/database" --collection=collectionName --out=outputFile.json

mongoexport \
  --uri="mongodb://127.0.0.1:27017/test" \
  --collection=coins \
  --out=coins.json \
  --type=json


ssh ubuntu@geng "mongodump --uri='mongodb://127.0.0.1:27017/test' --archive --gzip" > backup.gz
mongorestore --archive=backup.gz --gzip --uri="mongodb://localhost:27017/test"
mongorestore --archive=backup.gz --gzip --drop --uri="mongodb://localhost:27017/test"


mongosh test --eval '
db.getCollectionNames().forEach(c => db.getCollection(c).deleteMany({}));
'

use test // 或你的数据库名

db.coinstatuses.updateOne(
  { coinId: ObjectId("68f4d019debd56fb70364438") },
  {
    $set: {
      record: [
        {
          holder: {
            _id: ObjectId("688a2f367f34e4aff078e45e"),
            name: "SDKM",
            wallet: "B9KfW7mkWoqqYA5qixkq2gCMA9dh3cvw6UDPs7Vcmq67",
            avatar: "https://ipfs.io/ipfs/QmSF3ksYTRKGVesbd2y7NoAjdjZAfjyt1PmBUvKQxUAK2L",
            followers: [],
            following: [],
            __v: 0
          },
          time: ISODate("2025-10-19T11:48:01.000Z"),
          tokenAmount: 33165566675,
          lamportAmount: 1000000,
          swapDirection: 0,
          price: 0.000030001990033,
          tx: "4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t",
        },
        {
          holder: {
            _id: ObjectId("688a2f367f34e4aff078e45e"),
            name: "SDKM",
            wallet: "B9KfW7mkWoqqYA5qixkq2gCMA9dh3cvw6UDPs7Vcmq67",
            avatar: "https://ipfs.io/ipfs/QmSF3ksYTRKGVesbd2y7NoAjdjZAfjyt1PmBUvKQxUAK2L",
            followers: [],
            following: [],
            __v: 0
          },
          time: ISODate("2025-10-19T11:47:51.472Z"),
          tokenAmount: 0,
          lamportAmount: 0,
          swapDirection: 0,
          price: 0.00003,
          tx: "4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t",
        }
      ]
    }
  }
)


const coinId = ObjectId("68f4d019debd56fb70364438");
const holderId = ObjectId("688a2f367f34e4aff078e45e");
const holder = db.users.findOne({ _id: holderId });

print(holder)

db.coinstatuses.updateOne(
  { coinId },
  {
    $set: {
      record: [
        {
          holder,
          time: ISODate("2025-10-19T11:48:01.000Z"),
          tokenAmount: 33165566675,
          lamportAmount: 1000000,
          swapDirection: 0,
          price: 0.000030001990033,
          tx: "4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t",
        },
        {
          holder,
          time: ISODate("2025-10-19T11:47:51.472Z"),
          tokenAmount: 0,
          lamportAmount: 0,
          swapDirection: 0,
          price: 0.00003,
          tx: "4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t",
        }
      ]
    }
  }
);

curl 127.0.0.1:2223/recover/recoverTx?signature=4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t
curl 127.0.0.1:2223/coin/recover/launch?signature=4VUJu5wmFtQHfFc2toexx5AoATzA1z7nV5LT8zskPa5iD2FqWA4T1wVf73UASodQGpPVQXBiWQRDZSpTq4W7Mq4t
