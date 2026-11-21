"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const post_service_1 = __importDefault(require("./post.service"));
const post_validation_1 = require("./post.validation");
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const constants_1 = require("../../common/constants");
const router = (0, express_1.Router)({ strict: true, caseSensitive: true });
router.post("/", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).array("attachments", 3),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(post_validation_1.createPostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.createPost(req.user, req.validated.body, req.validated.files);
    return { status: 201, message: "Post created successfully", data };
}));
router.get("/all", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.getPostsUserSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.getPosts(req.user, req.validated.query);
    return { data };
}));
router.post("/reaction/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.reactionSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.addReaction(req.user, req.validated.params, req.validated.body);
    return { status: 201, message: "Reaction added successfully", data };
}));
router.patch("/reaction/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.reactionSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.updateReaction(req.user, req.validated.params, req.validated.body);
    return { message: "Reaction updated successfully", data };
}));
router.delete("/reaction/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.getPostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.deleteReaction(req.user, req.validated.params);
    return { message: "Reaction deleted successfully", data };
}));
router.patch("/:id", (0, middleware_1.authentication)(), (0, middleware_1.uploadMiddleware)({
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).array("attachments", 3),
    validation: constants_1.fileValidation.image,
    isRequired: false
}), (0, middleware_1.validation)(post_validation_1.updatePostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.updatePost(req.user, req.validated.params, req.validated.body, req.validated.files);
    return { message: "Post updated successfully", data, files: req.validated.files };
}));
router.delete("/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.getPostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.deletePost(req.user, req.validated.params);
    return { message: "Post deleted successfully", data };
}));
router.get("/:id", (0, middleware_1.authentication)(), (0, middleware_1.validation)(post_validation_1.getPostSchema), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await post_service_1.default.getPost(req.validated.params);
    return { data };
}));
exports.default = router;
