import express from 'express';
import cors from 'cors';
import { authController, commentController, postController, userController } from './modules';
import { globalErrorHandling } from './middleware';
import { bootStrap } from './database';
import { PORT } from './config';

const app: express.Application = express()

app.use(express.json(), cors())
bootStrap(app, PORT)

app.use("/auth", authController)
app.use("/user", userController)
app.use("/post", postController)
app.use("/comment", commentController)

app.use(globalErrorHandling)
app.all("/*anyThing", (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
    return res.status(404).json({ message: "Invalid app routing." })
})
