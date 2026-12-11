from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional
from app.routers.auth import verify_token
from app.database import get_db
from app.models import Product, CartItem as CartItemModel
from sqlalchemy.orm import Session

router = APIRouter()

# Pydantic models
class CartItem(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    subtotal: float
    image_url: Optional[str] = None

class CartResponse(BaseModel):
    items: List[CartItem]
    total_items: int
    subtotal: float
    tax: float
    shipping: float
    total: float

class AddToCartRequest(BaseModel):
    product_id: str
    quantity: int = 1

class UpdateCartItemRequest(BaseModel):
    quantity: int

def _build_cart_response(db: Session, user_id: str) -> CartResponse:
    rows = (
        db.query(CartItemModel)
        .filter(CartItemModel.user_id == user_id)
        .order_by(CartItemModel.id.asc())
        .all()
    )
    items = [
        CartItem(
            product_id=row.product_id,
            name=row.name,
            price=row.price,
            quantity=row.quantity,
            subtotal=row.subtotal,
            image_url=row.image_url,
        )
        for row in rows
    ]
    total_items = sum(item.quantity for item in items)
    subtotal = sum(item.subtotal for item in items)
    tax = subtotal * 0.08
    shipping = 0.0 if (subtotal == 0 or subtotal >= 50) else 5.99
    return CartResponse(
        items=items,
        total_items=total_items,
        subtotal=subtotal,
        tax=tax,
        shipping=shipping,
        total=subtotal + tax + shipping,
    )

@router.get("/", response_model=CartResponse)
async def get_cart(current_user_id: str = Depends(verify_token), db: Session = Depends(get_db)):
    """Get user's shopping cart from PostgreSQL"""
    return _build_cart_response(db, current_user_id)

@router.post("/add", response_model=CartResponse)
async def add_to_cart(
    request: AddToCartRequest,
    current_user_id: str = Depends(verify_token),
    db: Session = Depends(get_db),
):
    """Add item to persistent cart"""
    product_id = str(request.product_id)
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    existing = (
        db.query(CartItemModel)
        .filter(
            CartItemModel.user_id == current_user_id,
            CartItemModel.product_id == product_id,
        )
        .first()
    )
    if existing:
        existing.quantity += request.quantity
        existing.price = product.price
        existing.name = product.name
        existing.image_url = product.image_url
        existing.subtotal = product.price * existing.quantity
    else:
        db_item = CartItemModel(
            user_id=current_user_id,
            product_id=product_id,
            name=product.name,
            price=product.price,
            quantity=request.quantity,
            subtotal=product.price * request.quantity,
            image_url=product.image_url,
        )
        db.add(db_item)

    db.commit()
    return _build_cart_response(db, current_user_id)

@router.delete("/items/{product_id}")
async def remove_cart_item(
    product_id: str,
    current_user_id: str = Depends(verify_token),
    db: Session = Depends(get_db),
):
    """Remove item from persistent cart"""
    db.query(CartItemModel).filter(
        CartItemModel.user_id == current_user_id,
        CartItemModel.product_id == str(product_id),
    ).delete()
    db.commit()
    return {"message": "Item removed"}

@router.put("/items/{product_id}", response_model=CartResponse)
async def update_cart_item(
    product_id: str,
    request: UpdateCartItemRequest,
    current_user_id: str = Depends(verify_token),
    db: Session = Depends(get_db),
):
    """Update cart item quantity in PostgreSQL"""
    existing = (
        db.query(CartItemModel)
        .filter(
            CartItemModel.user_id == current_user_id,
            CartItemModel.product_id == str(product_id),
        )
        .first()
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Item not found in cart")

    if request.quantity <= 0:
        db.delete(existing)
    else:
        existing.quantity = request.quantity
        existing.subtotal = existing.price * request.quantity

    db.commit()
    return _build_cart_response(db, current_user_id)

@router.delete("/")
async def clear_cart(
    current_user_id: str = Depends(verify_token),
    db: Session = Depends(get_db),
):
    """Clear user's persistent shopping cart"""
    db.query(CartItemModel).filter(CartItemModel.user_id == current_user_id).delete()
    db.commit()
    return {"message": "Cart cleared"}
