"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.socketio = exports.counter = exports.io = void 0;
const socket_io_1 = require("socket.io");
const logger_1 = require("./logger");
exports.io = null;
exports.counter = 0;
const socketio = async (server) => {
    try {
        // Socket communication
        exports.io = new socket_io_1.Server(server, {
            cors: {
                origin: '*',
                methods: ['GET', 'POST'],
                credentials: false
            },
            pingInterval: 10000,
            pingTimeout: 2000
        });
        exports.io.on("connection", (socket) => {
            console.log(" --> ADD SOCKET", exports.counter);
            exports.counter++;
            exports.io && exports.io.emit("connectionUpdated", exports.counter);
            socket.on("disconnect", () => {
                console.log(" --> REMOVE SOCKET", exports.counter);
                exports.counter--;
                exports.io && exports.io.emit("connectionUpdated", exports.counter);
            });
        });
        logger_1.logger.info('  Socket server is running');
    }
    catch (err) {
        logger_1.logger.error('  Socket server run failed');
        console.error(err);
    }
};
exports.socketio = socketio;
//# sourceMappingURL=index.js.map