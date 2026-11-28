"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middleware_1 = require("../../middleware");
const user_validation_1 = require("./user.validation");
const user_service_1 = __importDefault(require("./user.service"));
const utils_1 = require("../../common/utils");
const enum_1 = require("../../common/enum");
const constants_1 = require("../../common/constants");
const router = (0, express_1.Router)({ strict: true, caseSensitive: true });
router.patch("/profile-image", (0, middleware_1.uploadMiddleware)({
    isRequired: true,
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK,
    }).single("avatar"),
    validation: constants_1.fileValidation.image,
}), (0, middleware_1.validation)(user_validation_1.userProfileImageSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.uploadProfileImage(req.validated.file, req.user);
    return { message: "Profile image uploaded successfully.", data };
}));
router.patch("/upload-cover-image", (0, middleware_1.uploadMiddleware)({
    isRequired: true,
    multerMiddleware: (0, utils_1.localFileUpload)({
        storageApproach: enum_1.StorageApproachEnum.DISK
    }).array("attachment", 2),
    validation: constants_1.fileValidation.image,
}), (0, middleware_1.validation)(user_validation_1.coverImageSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.uploadCoverImage(req.validated.files, req.user);
    return { message: "Cover image uploaded successfully.", data };
}));
router.get("/", (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.profile(req.user);
    return { data };
}));
router.patch("/", (0, middleware_1.validation)(user_validation_1.userDataSchemaToUpdate), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const user = await user_service_1.default.update(req.validated.body, req.user);
    return { message: "User updated successfully.", data: user };
}));
router.get("/all", (0, middleware_1.validation)(user_validation_1.allUsersSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const users = await user_service_1.default.allUsers(req.validated.query, req.user);
    return { data: users };
}));
router.get("/suggestions", (0, middleware_1.validation)(user_validation_1.suggestionsSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const users = await user_service_1.default.suggestions(req.validated.query, req.user);
    return { data: users };
}));
router.get("/notification", (0, middleware_1.validation)(user_validation_1.getNotificationSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.getNotifications(req.validated.query, req.user);
    return { data };
}));
router.patch("/notification/:id", (0, middleware_1.validation)(user_validation_1.seenNotificationSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const { message } = await user_service_1.default.readNotification(req.validated.params, req.validated.body, req.user);
    return { message };
}));
router.delete("/notification/:id", (0, middleware_1.validation)(user_validation_1.getUserSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.deleteNotification(req.validated.params, req.user);
    return { message: "Notification deleted successfully.", data };
}));
router.get("/followers/:id", (0, middleware_1.validation)(user_validation_1.getFollowSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const followers = await user_service_1.default.getFollowers(req.validated.params, req.validated.query, req.user);
    return { data: followers };
}));
router.get("/following/:id", (0, middleware_1.validation)(user_validation_1.getFollowSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const followings = await user_service_1.default.getFollowings(req.validated.params, req.validated.query, req.user);
    return { data: followings };
}));
router.patch("/follow/:id", (0, middleware_1.validation)(user_validation_1.getUserSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const { status, message, followed } = await user_service_1.default.follow(req.validated.params, req.user);
    return { status, message, data: { followed } };
}));
router.get("/:id", (0, middleware_1.validation)(user_validation_1.getUserSchema), (0, middleware_1.authentication)(), (0, middleware_1.ResponseFormatter)(async (req, res, next) => {
    const data = await user_service_1.default.getUser(req.validated.params, req.user);
    return { data };
}));
exports.default = router;
