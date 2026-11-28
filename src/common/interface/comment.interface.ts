import { ObjectIdType } from '../types';
import { IReaction } from './index';
export interface IComment {
    _id?: ObjectIdType;
    postId: ObjectIdType;
    parentId?:ObjectIdType;
    createdBy: ObjectIdType;
    content?: string;
    attachment?: string;
    reactions?: IReaction[];
    createdAt?: string;
    updatedAt?: string;
}