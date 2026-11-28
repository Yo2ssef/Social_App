import mongoose, { HydratedDocument } from 'mongoose';
import { IPost, IReaction } from '../../common/interface';
import { PrivacyEnum, ReactionEnum } from '../../common/enum';
export const reactionSchema = new mongoose.Schema<IReaction>(
    {
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        reaction: {
            type: String,
            enum: ReactionEnum,
            default: ReactionEnum.LIKE
        }
    },
    {
        timestamps: true,
        id: false,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
        optimisticConcurrency: true,
        versionKey: "versionData",
        collection: "REACTION_DB"
    }
)
const postSchema = new mongoose.Schema<IPost>(
    {
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        content: {
            type: String,
            minLength: 2,
            maxLength: 50000,
            required: function (): boolean { return !this.attachments?.length; }
        },
        attachments: [String],
        mentions: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],
        allowShare: Boolean,
        allowComments: Boolean,
        privacy: {
            type: Number,
            enum: PrivacyEnum,
            default: PrivacyEnum.PUBLIC
        },
        reactions: [reactionSchema]
    },
    {
        timestamps: true,
        id: false,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
        optimisticConcurrency: true,
        versionKey: "versionData",
        collection: "POST_DB"
    }
)

postSchema.virtual("comments", {
    ref: "Comment",
    localField: "_id",
    foreignField: "postId",
    justOne: true
})
export const PostModel = mongoose.models.Post || mongoose.model<IPost>("Post", postSchema)
export type HPost = HydratedDocument<IPost>