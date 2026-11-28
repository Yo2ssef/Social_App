"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const comment_service_1 = __importDefault(require("./comment.service"));
const comment_validation_1 = require("./comment.validation");
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const constants_1 = require("../../common/constants");
const post_validation_1 = require("../post/post.validation");
const router = (0, express_1.Router)({ strict: true, caseSensitive: true });
router.post("/:id", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).single("attachment"),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(comment_validation_1.createCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.createComment(req.user, req.validated.params, req.validated.body, req.validated.file);
    return { status: 201, message: "Comment created successfully.", data };
}));
router.get("/all", (0, middleware_1.authentication)(), (0, middleware_1.validation)(comment_validation_1.getCommentsPostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.getCommentsPost(req.validated.query);
    return { data };
}));
router.post("/reply/:id", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).single("attachment"),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(comment_validation_1.createCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.createReply(req.user, req.validated.params, req.validated.body, req.validated.file);
    return { status: 201, message: "Replay created successfully.", data };
}));
router.patch("/reply/:id", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).single("attachment"),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(comment_validation_1.updateCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.updateReply(req.user, req.validated.params, req.validated.body, req.validated.file);
    return { message: "Reply updated successfully", data };
}));
router.delete("/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(comment_validation_1.getCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.deleteReply(req.user, req.validated.params);
    return { message: "Reply deleted successfully", data };
}));
router.post("/reply/reaction/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.reactionSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const { result, message, status } = await comment_service_1.default.toggleReaction(req.user, req.validated.params, req.validated.body);
    return { status, message, data: result };
}));
router.post("/reaction/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.reactionSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const { result, message, status } = await comment_service_1.default.toggleReaction(req.user, req.validated.params, req.validated.body);
    return { status, message, data: result };
}));
router.patch("/:id", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).single("attachment"),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(comment_validation_1.updateCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.updateComment(req.user, req.validated.params, req.validated.body, req.validated.file);
    return { message: "Comment updated successfully", data };
}));
router.delete("/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(comment_validation_1.getCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.deleteComment(req.user, req.validated.params);
    return { message: "Comment deleted successfully", data };
}));
router.get("/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(comment_validation_1.getCommentSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await comment_service_1.default.getComment(req.validated.params);
    return { data };
}));
exports.default = router;
