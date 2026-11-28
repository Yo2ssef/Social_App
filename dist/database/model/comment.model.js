"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const index_1 = require("./index");
const exception_1 = require("../../common/exception");
const index_2 = require("./index");
const commentSchema = new mongoose_1.default.Schema({
    postId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "Post",
        required: true
    },
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    content: {
        type: String,
        minLength: 2,
        maxLength: 50000,
        required: function () { return !this.attachment; }
    },
    parentId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User"
    },
    attachment: String,
    reactions: [index_2.reactionSchema]
}, {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    versionKey: "versionData",
    collection: "COMMENT_DB"
});
commentSchema.pre("save", async function () {
    const postExists = await index_1.PostModel.exists({ _id: this.postId });
    if (!postExists) {
        throw new exception_1.BadRequestException("Post not found.");
    }
});
commentSchema.virtual("replies", {
    localField: "_id",
    foreignField: "parentId",
    ref: "Comment",
});
exports.CommentModel = mongoose_1.default.models.Comment || mongoose_1.default.model("Comment", commentSchema);
