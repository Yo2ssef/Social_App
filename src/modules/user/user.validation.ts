import z from 'zod';
import { generalValidationFields } from '../../common/utils';
import { languageEnum, NotificationSeenEnum } from '../../common/enum';
const { userName, phone, dateOfBirth, gender, jwt, id, file, page, limit, booleanFormData } = generalValidationFields;
export const tokenSchema = (lang: languageEnum) => {
    return z.object({
        token: jwt(lang)
    })
}
export const userDataSchemaToUpdate = (lang: languageEnum) => {
    return z.object({
        body: z.strictObject({
            userName: userName(lang).optional(),
            phone: phone(lang).optional(),
            dateOfBirth: dateOfBirth(lang).optional(),
            gender: gender(lang).optional()
        })
    })
}
export const getUserSchema = (lang: languageEnum) => {
    return z.object({
        params: z.strictObject({
            id: id(lang)
        })
    })
}
export const allUsersSchema = (lang: languageEnum) => {
    return z.object({
        query: z.strictObject({
            userName: z.string().min(3).max(20).regex(/^[a-zA-Z]+(?: [a-zA-Z]+)?$/).optional(),
            page: page(lang),
            limit: limit(lang)
        })
    })
}
export const userProfileImageSchema = (lang: languageEnum) => {
    return z.object({
        file: file({ lang, fieldname: "avatar" }).optional()
    })
}
export const coverImageSchema = (lang: languageEnum) => {
    return z.object({
        files: z.array(file({ lang, fieldname: "attachment" })).max(2).optional()
    })
}
export const suggestionsSchema = (lang: languageEnum) => {
    return z.object({
        query: z.strictObject({
            limit: limit(lang)
        })
    })
}
export const getFollowSchema = (lang: languageEnum) => {
    return z.object({
        params: z.strictObject({
            id: id(lang)
        }),
        query: z.strictObject({
            page: page(lang),
            limit: limit(lang)
        })
    })
}
export const getNotificationSchema = (lang: languageEnum) => {
    return z.object({
        query: z.strictObject({
            page: page(lang),
            limit: limit(lang),
            isSeen: booleanFormData(lang).optional()
        })
    })
}
export const seenNotificationSchema = (lang: languageEnum) => {
    return z.object({
        body: z.object({
            action: z.enum(NotificationSeenEnum).default(NotificationSeenEnum.ONE).optional()
        }),
        params: z.strictObject({
            id: id(lang)
        })
    }).superRefine((data, ctx) => {
        if (data.body.action === NotificationSeenEnum.ONE && !data.params.id) {
            ctx.addIssue({
                code: "custom",
                path: ["action", "params"],
                message: "Notification ID is required when action is set to ONE.",
            })
        }
    })
}