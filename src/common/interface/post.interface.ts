import { PrivacyEnum, ReactionEnum } from '../enum';
import { ObjectIdType } from '../types';
export interface IReaction {
    createdBy: ObjectIdType;
    reaction: ReactionEnum;
    createdAt?: string;
    updatedAt?: string;
}
export interface IPost {
    _id?: ObjectIdType;
    createdBy: ObjectIdType;
    content?: string;
    attachments?: string[];
    mentions?: ObjectIdType[];
    reactions?: IReaction[];
    privacy?: PrivacyEnum;
    allowShare: boolean;
    allowComments:boolean;
    createdAt?: string;
    updatedAt?: string;
}
