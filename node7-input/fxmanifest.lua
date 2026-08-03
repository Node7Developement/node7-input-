fx_version 'cerulean'
game 'rdr3'

rdr3_warning 'I acknowledge that this is a prerelease build of RedM, and I am aware my resources *will* become incompatible once RedM ships.'

name 'node7-input'
author 'NODE7 Development Studios'
description 'Standalone NODE7 RedM old-school book input system with physical categories, page turning, and tick-list selectors.'
version '1.0.8'

lua54 'yes'

shared_scripts {
    'client/config.lua'
}

client_scripts {
    'client/main.lua'
}

server_scripts {
    'server/main.lua'
}

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/styles/*.css',
    'html/script.js'
}
