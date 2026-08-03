[README.md](https://github.com/user-attachments/files/30661215/README.md)
# node7-input



<img width="935" height="564" alt="inputtttestttt" src="https://github.com/user-attachments/assets/866645f5-4169-4fdd-828a-4a6ab6341f4f" />



Standalone NODE7 RedM old-school book input system converted from the provided working input base.

## Features

- Bigger old-school open-book layout.
- Physical category tabs on the side of the book.
- Category/page switching with page-turn animation.
- Categories can be passed directly through `ShowInput`.
- Categories can also be registered by other scripts before opening input.
- Proper visible scrollbar on book pages.
- No jQuery.
- No external CSS/font/CDN dependencies.
- Same `ShowInput(data)` result flow.
- ACE-gated `/inputtest`.
- No SQL.
- No menu dependency.
- No unwanted gameplay hooks.

## Physical categories

Pass categories directly:

```lua
local result = exports['node7-input']:ShowInput({
    header = 'Character Details',
    submitText = 'Submit',
    categories = {
        { id = 'identity', label = 'Identity', order = 1, default = true },
        { id = 'background', label = 'Background', order = 2 },
        { id = 'status', label = 'Status', order = 3 }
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
            text = 'Short note',
            name = 'note',
            maxLength = 120
        },
        {
            category = 'status',
            type = 'radio',
            text = 'Alignment',
            name = 'status',
            options = {
                { value = 'citizen', text = 'Citizen' },
                { value = 'law', text = 'Law' }
            }
        }
    }
})
```

Each category becomes a physical tab/page.

## Register categories from another script

```lua
exports['node7-input']:RegisterCategory('identity', {
    label = 'Identity',
    order = 1,
    default = true
})

exports['node7-input']:RegisterCategory('background', {
    label = 'Background',
    order = 2
})
```

Then open an input and set fields to those categories:

```lua
exports['node7-input']:ShowInput({
    header = 'Application',
    inputs = {
        {
            category = 'identity',
            type = 'text',
            text = 'Name',
            name = 'name'
        },
        {
            category = 'background',
            type = 'textarea',
            text = 'Backstory',
            name = 'backstory'
        }
    }
})
```

## Category exports

```lua
exports['node7-input']:RegisterCategory(id, data)
exports['node7-input']:RegisterCategories(categories)
exports['node7-input']:ClearCategories()
exports['node7-input']:GetCategories()
```

Lowercase aliases are included too.

## Supported inputs

- `label`
- `text`
- `textarea`
- `password`
- `number`
- `radio`
- `select`
- `checkbox`
- `section`
- `category`
- `divider`
- `spacer`

`select` input data is preserved for compatibility, but it renders as a tick-list selector.

## Safe field options

```lua
{
    type = 'text',
    text = 'Character name',
    name = 'character_name',
    isRequired = true,
    default = 'Micah Bell',
    maxLength = 32,
    description = 'Use a realistic Red Dead style name.'
}
```

Also supported:

```lua
min = 18
max = 80
step = 1
minLength = 2
maxLength = 32
disabled = true
readOnly = true
description = 'Helper text under the field.'
```

## Test command

```cfg
exec @node7-input/permissions.cfg
ensure node7-input
```

Use in-game:

```txt
/inputtest
```

The command uses native command ACE:

```txt
command.inputtest
```

## v1.0.7

Centered the book UI on screen while keeping physical category tabs, page turning, exports, and ACE test command intact.


## v1.0.8

Changes:
- Removed native select-box rendering completely.
- `type = 'select'` now renders as a professional tick-list selector.
- Added aliases: `type = 'list'`, `type = 'optionlist'`, and `type = 'option_list'`.
- Tick-list choices keep returning the selected value under the same field name.
- Kept the book UI, physical categories, page turning, validation, and submit lock.
