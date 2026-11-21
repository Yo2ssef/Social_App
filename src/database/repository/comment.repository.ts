import { DatabaseRepository } from './base.repository';
import { CommentModel } from '../model';
import { IComment } from '../../common/interface';
export class CommentRepository extends DatabaseRepository<IComment> {
    constructor() { super(CommentModel) }
}
export const commentRepository = new CommentRepository()