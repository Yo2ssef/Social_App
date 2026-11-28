"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostModel = exports.reactionSchema = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const enum_1 = require("../../common/enum");
exports.reactionSchema = new mongoose_1.default.Schema({
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    reaction: {
        type: String,
        enum: enum_1.ReactionEnum,
        default: enum_1.ReactionEnum.LIKE
    }
}, {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    versionKey: "versionData",
    collection: "REACTION_DB"
});
const postSchema = new mongoose_1.default.Schema({
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    content: {
        type: String,
        minLength: 2,
        maxLength: 50000,
        required: function () { return !this.attachments?.length; }
    },
    attachments: [String],
    mentions: [{
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: "User"
        }],
    allowShare: Boolean,
    allowComments: Boolean,
    privacy: {
        type: Number,
        enum: enum_1.PrivacyEnum,
        default: enum_1.PrivacyEnum.PUBLIC
    },
    reactions: [exports.reactionSchema]
}, {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    versionKey: "versionData",
    collection: "POST_DB"
});
postSchema.virtual("comments", {
    ref: "Comment",
    localField: "_id",
    foreignField: "postId",
    justOne: true
});
exports.PostModel = mongoose_1.default.models.Post || mongoose_1.default.model("Post", postSchema);
