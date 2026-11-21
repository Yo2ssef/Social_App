import { ObjectIdType } from '../types';
export interface IFollow {
    follower: ObjectIdType;
    following: ObjectIdType;
    createdAt?: string;
    updatedAt?: string;
}