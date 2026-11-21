import express from 'express';
import cors from 'cors';
import { authController, commentController, postController, userController } from './modules';
import { globalErrorHandling } from './middleware';
import { bootStrap } from './database';
import { PORT } from './config';
import { cloudService } from './common/service';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
const app: express.Application = express()
const s3WriteResponse = promisify(pipeline)
bootStrap(app, PORT)
app.use(express.json(), cors())

app.get(`/uploads/*path`, async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const Key: string = (req.params.path as unknown as string[]).join("/")
    const { download = "false", fileName = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false", fileName?: string }
    const { Body, ContentType } = await cloudService.getAsset({ Key })
    res.setHeader(
        "Content-Type",
        ContentType || "application/octet-stream"
    )
    res.set("Cross-Origin-Recourse=Policy", "cross-origin")
    if (download == "true") {
        res.setHeader("Content-Disposition", `attachment; fileName=${fileName}`)
    }
    return await s3WriteResponse(Body as NodeJS.ReadableStream, res)
})

app.use("/auth", authController)
app.use("/user", userController)
app.use("/post", postController)
app.use("/comment", commentController)

app.use(globalErrorHandling)
app.all("/*anyThing", (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
    return res.status(404).json({ message: "Invalid app routing." })
})
