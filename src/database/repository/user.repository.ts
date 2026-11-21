import { DatabaseRepository } from "./base.repository";
import { IUser } from "../../common/interface";
import { UserModel } from '../model';
export class UserRepository extends DatabaseRepository<IUser> {
    constructor() { super(UserModel) }
}
export const userRepository = new UserRepository()