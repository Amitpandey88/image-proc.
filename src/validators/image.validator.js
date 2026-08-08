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

const watermarkSchema = z.object({
  text: z.string().min(1).max(200).default("Watermark"),
  fontSize: positiveInt.max(400).default(48),
  color: z.string().regex(/^#?[0-9a-fA-F]{3,8}$|^white$|^black$/i, "Invalid color").default("white"),
  opacity: z.number().min(0).max(1).default(0.6),
  position: z.enum([
    "center", "north", "south", "east", "west",
    "northeast", "northwest", "southeast", "southwest",
  ]).default("southeast"),
});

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

export const transformSchema = z
  .object({
    transformations: z
      .object({
        resize: resizeSchema.optional(),
        crop: cropSchema.optional(),
        rotate: z.number().min(-360).max(360).optional(),
        flip: z.boolean().optional(),
        mirror: z.boolean().optional(),
        watermark: watermarkSchema.optional(),
        compress: z
          .object({
            quality: z.number().int().min(1).max(100).default(80),
          })
          .optional(),
        format: formatEnum.optional(),
        filters: filtersSchema.optional(),
      })
      .refine((v) => Object.keys(v).length > 0, {
        message: "Provide at least one transformation",
      }),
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
