import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { authentication, ResponseFormatter, validation, uploadMiddleware } from '../../middleware';
import postService from './post.service';
import { createPostSchema, getPostSchema, getPostsUserSchema, reactionSchema, updatePostSchema } from './post.validation';
import { localFileUpload } from '../../common/utils';
import { StorageApproachEnum } from '../../common/enum';
import { fileValidation } from '../../common/constants';
const router = Router({ strict: true, caseSensitive: true });

router.post("/",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(createPostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.createPost(
            req.user,
            req.validated.body,
            req.validated.files
        )
        return { status: 201, message: "Post created successfully", data }
    })
)

router.get("/all",
    authentication(),
    validation(getPostsUserSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.getPosts(req.user, req.validated.query)
        return { data }
    })
)

router.post("/reaction/:id",
    authentication(),
    validation(reactionSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.addReaction(req.user, req.validated.params, req.validated.body)
        return { status: 201, message: "Reaction added successfully", data }
    })
)

router.patch("/reaction/:id",
    authentication(),
    validation(reactionSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.updateReaction(req.user, req.validated.params, req.validated.body)
        return { message: "Reaction updated successfully", data }
    })
)

router.delete("/reaction/:id",
    authentication(),
    validation(getPostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.deleteReaction(req.user, req.validated.params)
        return { message: "Reaction deleted successfully", data }
    })
)

router.patch("/:id",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({
            storageApproach: StorageApproachEnum.DISK
        }).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(updatePostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.updatePost(
            req.user,
            req.validated.params,
            req.validated.body,
            req.validated.files
        )
        return { message: "Post updated successfully", data, files: req.validated.files }
    })
)

router.delete("/:id",
    authentication(),
    validation(getPostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.deletePost(req.user, req.validated.params)
        return { message: "Post deleted successfully", data }
    })
)

router.get("/:id",
    authentication(),
    validation(getPostSchema),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction) => {
        const data = await postService.getPost(req.validated.params)
        return { data }
    })
)

export default router