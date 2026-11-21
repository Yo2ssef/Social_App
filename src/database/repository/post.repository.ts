import { DatabaseRepository } from './base.repository';
import { IPost } from '../../common/interface';
import { PostModel } from '../model';
export class PostRepository extends DatabaseRepository<IPost> {
    constructor() { super(PostModel) }
}
export const postRepository = new PostRepository()