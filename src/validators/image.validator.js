import { z } from "zod";

const positiveInt = z.number().int().positive();
const nonNegativeInt = z.number().int().nonnegative();

const resizeSchema = z.object({
  width: positiveInt.max(10000).optional(),
  height: positiveInt.max(10000).optional(),
  fit: z
    .enum(["cover", "contain", "fill", "inside", "outside"])
    .optional(),
  position: z.string().optional(),
}).refine((v) => v.width !== undefined || v.height !== undefined, {
  message: "resize requires at least width or height",
});

const cropSchema = z.object({
  width: positiveInt.max(10000),
  height: positiveInt.max(10000),
  x: nonNegativeInt.default(0),
  y: nonNegativeInt.default(0),
});

const upscaleSchema = z.object({
  factor: z.union([z.literal(2), z.literal(4)]),
  clarity: z.number().min(0.5).max(3.0).optional().default(1.5),
});

const watermarkSchema = z.object({
  text: z.string().min(1).max(200).default("Watermark"),
  fontSize: positiveInt.max(400).default(48),
  color: z.string().default("white"),
  opacity: z.number().min(0).max(1).default(0.6),
  position: z.enum([
    "center", "north", "south", "east", "west",
    "northeast", "northwest", "southeast", "southwest",
  ]).default("southeast"),
});

const memeSchema = z.object({
  topText: z.string().max(300).optional(),
  bottomText: z.string().max(300).optional(),
  fontSize: positiveInt.max(200).optional().default(48),
  color: z.string().optional().default("#ffffff"),
});

const privacyZoneSchema = z.object({
  x: nonNegativeInt.default(0),
  y: nonNegativeInt.default(0),
  width: positiveInt.max(10000),
  height: positiveInt.max(10000),
  mode: z.enum(["blur", "pixelate"]).default("blur"),
  intensity: z.number().min(1).max(100).default(20),
});

const effectsSchema = z.object({
  saturation: z.number().min(0).max(5).optional(),
  hue: z.number().min(-360).max(360).optional(),
  vignette: z.number().min(0).max(1).optional(),
  frame: z.object({
    width: z.number().min(0).max(100).default(0),
    color: z.string().default("#ffffff"),
  }).optional(),
}).partial();

const backgroundSchema = z.object({
  remove: z.boolean().optional(),
  replaceColor: z.string().optional(),
  tolerance: z.number().min(0).max(100).optional(),
}).partial();

const filtersSchema = z.object({
  grayscale: z.boolean().optional(),
  sepia: z.boolean().optional(),
  negate: z.boolean().optional(),
  blur: z.number().min(0.3).max(100).optional(),
  sharpen: z.boolean().optional(),
  brightness: z.number().min(0).max(2).optional(),
  contrast: z.number().min(0).max(2).optional(),
}).partial();

const formatEnum = z.enum(["jpeg", "jpg", "png", "webp", "avif", "tiff", "gif"]);

export const transformationsObjectSchema = z
  .object({
    resize: resizeSchema.optional(),
    crop: cropSchema.optional(),
    upscale: upscaleSchema.optional(),
    rotate: z.number().min(-360).max(360).optional(),
    flip: z.boolean().optional(),
    mirror: z.boolean().optional(),
    watermark: watermarkSchema.optional(),
    meme: memeSchema.optional(),
    privacyZone: privacyZoneSchema.optional(),
    effects: effectsSchema.optional(),
    background: backgroundSchema.optional(),
    compress: z
      .object({
        quality: z.number().int().min(1).max(100).default(85),
      })
      .optional(),
    format: formatEnum.optional(),
    filters: filtersSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Provide at least one transformation",
  });

export const transformSchema = z
  .object({
    transformations: transformationsObjectSchema,
  })
  .superRefine((val, ctx) => {
    if (val.transformations.format === "jpg") {
      val.transformations.format = "jpeg";
    }
    const f = val.transformations.filters;
    if (f?.grayscale && f?.sepia) {
      ctx.addIssue({
        code: "custom",
        path: ["transformations", "filters", "grayscale"],
        message: "Cannot apply grayscale and sepia simultaneously",
      });
    }
  });

export const batchTransformSchema = z.object({
  imageIds: z.array(positiveInt).min(1).max(50),
  transformations: transformationsObjectSchema,
});

export const htmlToImageSchema = z.object({
  url: z.string().url().optional(),
  html: z.string().optional(),
  width: positiveInt.max(3840).default(1200),
  height: positiveInt.max(2160).default(800),
  format: z.enum(["png", "jpeg", "webp"]).default("png"),
}).refine((v) => v.url || v.html, {
  message: "Must provide either url or html",
});
