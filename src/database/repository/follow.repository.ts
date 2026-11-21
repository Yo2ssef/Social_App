import { DatabaseRepository } from './base.repository';
import { IFollow } from '../../common/interface';
import { FollowModel } from '../model';
export class FollowRepository extends DatabaseRepository<IFollow> {
    constructor() { super(FollowModel) }
}
export const followRepository = new FollowRepository()