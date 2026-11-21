import { ObjectIdType } from '../types';
export interface IComment {
    _id?: ObjectIdType;
    postId: ObjectIdType;
    createdBy: ObjectIdType;
    content?: string;
    attachment?: string;
    createdAt?: string;
    updatedAt?: string;
}