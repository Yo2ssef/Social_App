import { HUser } from '../../database';
import { JwtPayloadType } from './index';
declare module "express-serve-static-core" {
    interface Request {
        validated:any;
        user:HUser;
        payload:JwtPayloadType;
    }
}