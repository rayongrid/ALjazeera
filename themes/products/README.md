# تخصيص شكل المنتجات (themes/products)

الفولدر ده بيتحكم فيه برنامج الأدمن (شاشة "تخصيص الشكل" في تعديل أي منتج).
كل منتج عليه تخصيص له ملف `<category>__<slug>.json` (نفس id المنتج بس "/" بتتحول لـ "__").
مثال: `mouse/logitech-mouse-1` ← `mouse__logitech-mouse-1.json`. لو مفيش ملف، المنتج بياخد الشكل الافتراضي.

```json
{
  "sameForBothModes": true,
  "light": {
    "background": "#FFFBF6", "text": "#0F2A4A", "textSoft": "#47566E",
    "border": "#E3EAF5", "button": "#F28C38",
    "borderRadius": 24, "borderStyle": "solid",
    "shadow": { "enabled": true, "color": "#0F2A4A", "opacity": 0.12, "blur": 34, "y": 14 }
  }
}
```
- كل الحقول اختيارية. موقع ALjazeera بمظهر فاتح واحد، فبيتطبق `light` دايمًا (`dark` بيتتجاهل).
- التخصيص بيتحقن كـ CSS محدّد النطاق على كارت المنتج وصفحته بس — مفيش تأثير على منتجات تانية.
