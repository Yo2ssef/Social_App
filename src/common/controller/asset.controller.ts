import { Router } from 'express';
import type { Request, Response } from 'express';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
import { cloudService } from '../service';
import { validation } from '../../middleware';
import { z } from 'zod'
import { languageEnum } from '../enum';
const router = Router()
const s3WriteResponse = promisify(pipeline)

const assetSchema = (lang: languageEnum) => {
    return z.object({
        params: z.strictObject({
            path: z.array(z.string()).min(1)
        }),
        query: z.object({
            download: z.stringbool({
                truthy: ["true"],
                falsy: ["false"]
            }).default(false),
            fileName: z.string().optional()
        })
    })
}
export type AssetDTO = z.infer<ReturnType<typeof assetSchema>>

const sendAsset = async (
    res: Response,
    { Key, download, fileName }: {
        Key: string
        download: boolean
        fileName: string
    }
) => {
    const { Body, ContentType } = await cloudService.getAsset({ Key })
    res.set({
        "Content-Type": ContentType || "application/octet-stream",
        "Cross-Origin-Resource-Policy": "cross-origin"
    })
    if (download) {
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${fileName}"`
        )
    }

    return s3WriteResponse(Body as NodeJS.ReadableStream, res)
}

router.get(
    "/uploads/*path",
    validation(assetSchema),
    async (req: Request, res: Response) => {
        const { params, query } = req.validated as AssetDTO
        return sendAsset(res, {
            Key: params.path.join("/"),
            download: query.download,
            fileName: query.fileName ?? params.path.at(-1)!
        })
    }
)

export default router