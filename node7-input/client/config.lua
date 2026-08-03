Config = Config or {}

Config.ResourceName = 'node7-input'
Config.Style = 'book'

Config.Ace = {
    Admin = 'node7.input.admin',
    Test = 'node7.input.test',
}

Config.TestCommand = 'inputtest'

Config.Sound = {
    Enabled = true,
    Name = 'SELECT',
    Set = 'RDRO_Character_Creator_Sounds',
}

-- Submit stays hidden until every category page has been opened.
Config.RequireCategoryReview = true
Config.ShowPageNavigation = true

-- Shared item-image source used by shops and other scripts.
-- Passing image = 'bread.png' or item = 'bread' resolves to:
-- https://cfx-nui-node7-inventory/html/images/bread.png
Config.Images = {
    Enabled = true,
    Resource = 'node7-inventory',
    Path = 'html/images',
    Extension = 'png',
}

-- Optional category layouts. Use categoryPreset = 'shop', 'application', etc.
Config.CategoryPresets = {
    general = {
        { id = 'general', label = 'General', order = 1, default = true },
        { id = 'details', label = 'Details', order = 2 },
        { id = 'options', label = 'Options', order = 3 },
        { id = 'confirmation', label = 'Confirm', order = 4 },
    },
    shop = {
        { id = 'catalog', label = 'Catalog', order = 1, default = true },
        { id = 'quantity', label = 'Quantity', order = 2 },
        { id = 'payment', label = 'Payment', order = 3 },
        { id = 'delivery', label = 'Delivery', order = 4 },
        { id = 'confirmation', label = 'Confirm', order = 5 },
    },
    application = {
        { id = 'identity', label = 'Identity', order = 1, default = true },
        { id = 'background', label = 'Background', order = 2 },
        { id = 'experience', label = 'Experience', order = 3 },
        { id = 'availability', label = 'Availability', order = 4 },
        { id = 'references', label = 'References', order = 5 },
        { id = 'confirmation', label = 'Confirm', order = 6 },
    },
    property = {
        { id = 'property', label = 'Property', order = 1, default = true },
        { id = 'access', label = 'Access', order = 2 },
        { id = 'storage', label = 'Storage', order = 3 },
        { id = 'permissions', label = 'Permissions', order = 4 },
        { id = 'confirmation', label = 'Confirm', order = 5 },
    },
    employment = {
        { id = 'job', label = 'Job', order = 1, default = true },
        { id = 'rank', label = 'Rank', order = 2 },
        { id = 'schedule', label = 'Schedule', order = 3 },
        { id = 'pay', label = 'Pay', order = 4 },
        { id = 'confirmation', label = 'Confirm', order = 5 },
    },
}
