import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getCustomerCartState,
  getGuestCart,
  saveCustomerCartState,
  saveGuestCart,
} from '@ofs/demo-db';
import type { CartItem } from '@ofs/types';
import {
  GUEST_CART_COOKIE,
  GUEST_WISHLIST_COOKIE,
  verifyCustomerSession,
} from '../../../lib/customer-auth';

export const dynamic = 'force-dynamic';

function readGuestWishlist(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((v): v is string => typeof v === 'string')))
      : [];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    const session = await verifyCustomerSession();
    if (session) {
      const state = await getCustomerCartState(session.uid);
      return NextResponse.json({
        authenticated: true,
        cart: state.cart,
        wishlist: state.wishlist,
        warnings: state.warnings,
      });
    }

    const cookieStore = await cookies();
    const guestId = cookieStore.get(GUEST_CART_COOKIE)?.value;
    const guestCart = guestId
      ? await getGuestCart(guestId)
      : { items: [], warnings: [] };
    const wishlist = readGuestWishlist(
      cookieStore.get(GUEST_WISHLIST_COOKIE)?.value
    );

    return NextResponse.json({
      authenticated: false,
      cart: guestCart.items,
      wishlist,
      warnings: guestCart.warnings,
    });
  } catch (err) {
    console.error('[storefront/api/cart] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to load shopping cart' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = (await req.json()) as {
      cart?: CartItem[];
      wishlist?: string[];
    };

    const session = await verifyCustomerSession();
    if (session) {
      const state = await saveCustomerCartState(session.uid, {
        cart: Array.isArray(body.cart) ? body.cart : undefined,
        wishlist: Array.isArray(body.wishlist) ? body.wishlist : undefined,
      });
      return NextResponse.json({
        ok: true,
        authenticated: true,
        cart: state.cart,
        wishlist: state.wishlist,
        warnings: state.warnings,
      });
    }

    const cookieStore = await cookies();
    const guestId =
      cookieStore.get(GUEST_CART_COOKIE)?.value || `guest-${crypto.randomUUID()}`;
    cookieStore.set(GUEST_CART_COOKIE, guestId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    const cartResult = Array.isArray(body.cart)
      ? await saveGuestCart(guestId, body.cart)
      : await getGuestCart(guestId);

    const existingWishlist = readGuestWishlist(
      cookieStore.get(GUEST_WISHLIST_COOKIE)?.value
    );
    const nextWishlist = Array.isArray(body.wishlist)
      ? Array.from(
          new Set(body.wishlist.filter((v): v is string => typeof v === 'string'))
        )
      : existingWishlist;

    if (Array.isArray(body.wishlist)) {
      cookieStore.set(GUEST_WISHLIST_COOKIE, JSON.stringify(nextWishlist), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return NextResponse.json({
      ok: true,
      authenticated: false,
      cart: cartResult.items,
      wishlist: nextWishlist,
      warnings: cartResult.warnings,
    });
  } catch (err) {
    console.error('[storefront/api/cart] PUT failed:', err);
    return NextResponse.json(
      { error: 'Failed to update shopping cart' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const session = await verifyCustomerSession();
    if (session) {
      const state = await saveCustomerCartState(session.uid, { cart: [] });
      return NextResponse.json({
        ok: true,
        cart: state.cart,
        wishlist: state.wishlist,
        warnings: [],
      });
    }

    const cookieStore = await cookies();
    const guestId = cookieStore.get(GUEST_CART_COOKIE)?.value;
    if (guestId) {
      await saveGuestCart(guestId, []);
    }
    const wishlist = readGuestWishlist(
      cookieStore.get(GUEST_WISHLIST_COOKIE)?.value
    );
    return NextResponse.json({
      ok: true,
      cart: [],
      wishlist,
      warnings: [],
    });
  } catch (err) {
    console.error('[storefront/api/cart] DELETE failed:', err);
    return NextResponse.json(
      { error: 'Failed to clear shopping cart' },
      { status: 500 }
    );
  }
}
