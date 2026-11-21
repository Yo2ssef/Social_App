import { Types } from 'mongoose';
export const generateObjectId = (): Types.ObjectId => {
    return new Types.ObjectId();
};