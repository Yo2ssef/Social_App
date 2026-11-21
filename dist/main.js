"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const database_1 = require("./database");
const config_1 = require("./config");
const service_1 = require("./common/service");
const node_util_1 = require("node:util");
const node_stream_1 = require("node:stream");
const app = (0, express_1.default)();
const s3WriteResponse = (0, node_util_1.promisify)(node_stream_1.pipeline);
(0, database_1.bootStrap)(app, config_1.PORT);
app.use(express_1.default.json(), (0, cors_1.default)());
app.get(`/uploads/*path`, async (req, res, next) => {
    const Key = req.params.path.join("/");
    const { download = "false", fileName = req.params.path.pop() } = req.query;
    const { Body, ContentType } = await service_1.cloudService.getAsset({ Key });
    res.setHeader("Content-Type", ContentType || "application/octet-stream");
    res.set("Cross-Origin-Recourse=Policy", "cross-origin");
    if (download == "true") {
        res.setHeader("Content-Disposition", `attachment; fileName=${fileName}`);
    }
    return await s3WriteResponse(Body, res);
});
app.use("/auth", modules_1.authController);
app.use("/user", modules_1.userController);
app.use("/post", modules_1.postController);
app.use("/comment", modules_1.commentController);
app.use(middleware_1.globalErrorHandling);
app.all("/*anyThing", (req, res, next) => {
    return res.status(404).json({ message: "Invalid app routing." });
});
