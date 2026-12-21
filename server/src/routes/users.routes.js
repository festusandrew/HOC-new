import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/index.js';
import { asyncHandler, created, ok } from '../utils/response.js';
import { badRequest, notFound } from '../utils/errors.js';
import { requireAuth, validate } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const profileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(30).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const addressSchema = z.object({
  label: z.string().max(40).optional().default('Home'),
  firstName: z.string().min(1).max(60),
  lastName: z.string().min(1).max(60),
  phone: z.string().max(30).optional().default(''),
  street: z.string().min(3).max(200),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  country: z.string().max(80).optional().default('Nigeria'),
  postalCode: z.string().max(20).optional().default(''),
  isDefault: z.boolean().optional().default(false),
});

router.patch(
  '/me',
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: req.body }, { new: true });
    return ok(res, { user }, 'Profile updated.');
  })
);

router.patch(
  '/me/password',
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+passwordHash');
    const valid = await user.comparePassword(req.body.currentPassword);
    if (!valid) throw badRequest('Current password is incorrect.');
    user.passwordHash = await User.hashPassword(req.body.newPassword);
    await user.save();
    return ok(res, null, 'Password updated.');
  })
);

router.get(
  '/me/addresses',
  asyncHandler(async (req, res) => {
    return ok(res, { addresses: req.user.addresses || [] });
  })
);

router.post(
  '/me/addresses',
  validate(addressSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (req.body.isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    user.addresses.push(req.body);
    await user.save();
    return created(res, { addresses: user.addresses }, 'Address saved.');
  })
);

router.patch(
  '/me/addresses/:id',
  validate(addressSchema.partial()),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const addr = user.addresses.id(req.params.id);
    if (!addr) throw notFound('Address not found.');
    if (req.body.isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    Object.assign(addr, req.body);
    await user.save();
    return ok(res, { addresses: user.addresses }, 'Address updated.');
  })
);

router.delete(
  '/me/addresses/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const addr = user.addresses.id(req.params.id);
    if (!addr) throw notFound('Address not found.');
    addr.deleteOne();
    await user.save();
    return ok(res, { addresses: user.addresses }, 'Address deleted.');
  })
);

export default router;
