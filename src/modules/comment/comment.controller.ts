import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { authentication, ResponseFormatter, validation, uploadMiddleware } from '../../middleware';
import commentService from './comment.service';
import { createCommentSchema, getCommentSchema, getCommentsPostSchema, updateCommentSchema } from './comment.validation';
import { localFileUpload } from '../../common/utils';
import { StorageApproachEnum } from '../../common/enum';
import { fileValidation } from '../../common/constants';
import { reactionSchema } from '../post/post.validation';

const router = Router({ strict: true, caseSensitive: true });

router.post("/:id",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).single("attachment"),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(createCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.createComment(
            req.user,
            req.validated.params,
            req.validated.body,
            req.validated.file
        )
        return { status: 201, message: "Comment created successfully.", data }
    })
)

router.get("/all",
    authentication(),
    validation(getCommentsPostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.getCommentsPost(req.validated.query)
        return { data }
    })
)

router.post("/reply/:id",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).single("attachment"),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(createCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.createReply(
            req.user,
            req.validated.params,
            req.validated.body,
            req.validated.file
        )
        return { status: 201, message: "Replay created successfully.", data }
    })
)

router.patch("/reply/:id",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).single("attachment"),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(updateCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.updateReply(
            req.user,
            req.validated.params,
            req.validated.body,
            req.validated.file
        )
        return { message: "Reply updated successfully", data }
    })
)

router.delete("/:id",
    authentication(),
    validation(getCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.deleteReply(req.user, req.validated.params)
        return { message: "Reply deleted successfully", data }
    })
)

router.post("/reply/reaction/:id",
    authentication(),
    validation(reactionSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const { result, message, status } = await commentService.toggleReaction(
            req.user,
            req.validated.params,
            req.validated.body
        )
        return { status, message, data: result }
    })
)

router.post("/reaction/:id",
    authentication(),
    validation(reactionSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const { result, message, status } = await commentService.toggleReaction(
            req.user,
            req.validated.params,
            req.validated.body
        )
        return { status, message, data: result }
    })
)

router.patch("/:id",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).single("attachment"),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(updateCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.updateComment(
            req.user,
            req.validated.params,
            req.validated.body,
            req.validated.file
        )
        return { message: "Comment updated successfully", data }
    })
)

router.delete("/:id",
    authentication(),
    validation(getCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.deleteComment(req.user, req.validated.params)
        return { message: "Comment deleted successfully", data }
    })
)

router.get("/:id",
    authentication(),
    validation(getCommentSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await commentService.getComment(req.validated.params)
        return { data }
    })
)

export default router