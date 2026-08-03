[README.md](https://github.com/user-attachments/files/30666919/README.md)
# node7-input













<img width="1179" height="640" alt="inputcompleteupdate" src="https://github.com/user-attachments/assets/c05e8019-7966-4e73-accb-e6c21086fa06" />






Standalone NODE7 RedM book-style input system for `node7-core` resources.

## v1.1.0 features

- Unlimited physical category pages with a scrollable tab rail.
- Built-in category presets for general forms, shops, applications, properties, and employment.
- Submit remains completely hidden until every category page has been reviewed.
- Previous and Next Page controls with review progress.
- Values remain intact when moving between category pages.
- Full-form validation checks every page, not only the currently visible page.
- Shared `node7-inventory/html/images` support for shops and other resources.
- Item images work on list, radio, checkbox, product, and item-preview entries.
- Broken or missing images hide cleanly instead of leaving an empty-image error.
- Delegated NUI event handling to avoid repeated listeners when pages change.
- No jQuery, SQL, CDN, or required menu dependency.

## Basic use

```lua
local result = exports['node7-input']:ShowInput({
    header = 'Character Details',
    submitText = 'Submit',
    categories = {
        { id = 'identity', label = 'Identity', order = 1, default = true },
        { id = 'background', label = 'Background', order = 2 },
        { id = 'confirmation', label = 'Confirm', order = 3 }
    },
    inputs = {
        {
            category = 'identity',
            type = 'text',
            text = 'Character name',
            name = 'character_name',
            isRequired = true,
            maxLength = 32
        },
        {
            category = 'background',
            type = 'textarea',
            text = 'Background',
            name = 'background',
            maxLength = 180
        },
        {
            category = 'confirmation',
            type = 'checkbox',
            text = 'Confirmation',
            name = 'confirmation',
            isRequired = true,
            options = {
                { value = 'confirmed', text = 'The information above is accurate.' }
            }
        }
    }
})
```

The Submit button is not displayed until all three category pages have been opened.

## Category presets

Available presets:

- `general`
- `shop`
- `application`
- `property`
- `employment`

Use a preset instead of manually declaring categories:

```lua
local result = exports['node7-input']:ShowInput({
    header = 'General Store',
    categoryPreset = 'shop',
    inputs = {
        -- catalog, quantity, payment, delivery, confirmation
    }
})
```

### Register another preset

```lua
exports['node7-input']:RegisterCategoryPreset('stable', {
    { id = 'horses', label = 'Horses', order = 1, default = true },
    { id = 'equipment', label = 'Equipment', order = 2 },
    { id = 'payment', label = 'Payment', order = 3 },
    { id = 'confirmation', label = 'Confirm', order = 4 }
})
```

## Inventory image support

The default image source is:

```txt
node7-inventory/html/images
```

A shop can pass an inventory image filename directly:

```lua
local result = exports['node7-input']:ShowInput({
    header = 'General Store',
    submitText = 'Purchase',
    categoryPreset = 'shop',
    inputs = {
        {
            category = 'catalog',
            type = 'itemlist',
            text = 'Select an item',
            name = 'item',
            isRequired = true,
            options = {
                {
                    value = 'bread',
                    text = 'Bread',
                    description = 'Fresh baked bread.',
                    image = 'bread.png',
                    price = '$2.00',
                    stock = 12
                },
                {
                    value = 'water',
                    text = 'Water',
                    image = 'water.png',
                    price = '$1.00'
                }
            }
        },
        {
            category = 'quantity',
            type = 'number',
            text = 'Quantity',
            name = 'quantity',
            default = 1,
            min = 1,
            max = 20,
            isRequired = true
        },
        {
            category = 'payment',
            type = 'list',
            text = 'Payment method',
            name = 'payment',
            options = {
                { value = 'cash', text = 'Cash' },
                { value = 'bank', text = 'Bank' }
            }
        },
        {
            category = 'delivery',
            type = 'label',
            text = 'Items will be delivered to your inventory.'
        },
        {
            category = 'confirmation',
            type = 'checkbox',
            text = 'Confirm purchase',
            name = 'confirmation',
            isRequired = true,
            options = {
                { value = 'confirmed', text = 'Confirm this purchase.' }
            }
        }
    }
})
```

You can also use an item name without an extension:

```lua
{ item = 'bread' }
```

It resolves to:

```txt
https://cfx-nui-node7-inventory/html/images/bread.png
```

Override the image resource for one entry:

```lua
{
    image = 'horse_brush.png',
    imageResource = 'node7-stables',
    imagePath = 'html/images'
}
```

Override the default source for one complete input:

```lua
imageConfig = {
    enabled = true,
    resource = 'another-inventory',
    path = 'html/images',
    extension = 'png'
}
```

`node7-input` does not require `node7-inventory` to open. The image is simply hidden if the source image cannot be loaded.

## Submission review settings

Review gating is enabled globally in `client/config.lua`:

```lua
Config.RequireCategoryReview = true
Config.ShowPageNavigation = true
```

A specific form can override it:

```lua
requireCategoryReview = false,
showPageNavigation = false
```

## Supported input types

- `label`
- `text`
- `textarea`
- `password`
- `number`
- `email`
- `tel` / `telephone`
- `date`
- `time`
- `radio`
- `select`
- `list`
- `optionlist` / `option_list`
- `itemlist`
- `shoplist`
- `products`
- `checkbox`
- `toggle`
- `multicheck`
- `image`
- `item`
- `itemcard`
- `item-preview`
- `product`
- `section`
- `category`
- `header`
- `divider`
- `spacer`

## Category exports

```lua
exports['node7-input']:RegisterCategory(id, data)
exports['node7-input']:RegisterCategories(categories)
exports['node7-input']:ClearCategories()
exports['node7-input']:GetCategories()

exports['node7-input']:RegisterCategoryPreset(name, categories)
exports['node7-input']:GetCategoryPreset(name)
exports['node7-input']:GetCategoryPresets()
```

Lowercase aliases are included.

## Field options

```lua
{
    type = 'text',
    text = 'Character name',
    name = 'character_name',
    isRequired = true,
    default = 'Arthur Morgan',
    minLength = 2,
    maxLength = 32,
    disabled = false,
    readOnly = false,
    description = 'Use a realistic name.'
}
```

Number fields also support:

```lua
min = 1,
max = 20,
step = 1
```

## Installation

```cfg
exec @node7-input/permissions.cfg
ensure node7-input
```

No SQL is required.

## Test command

```txt
/inputtest
```

The command uses native command ACE:

```txt
command.inputtest
```
