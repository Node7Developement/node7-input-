fx_version 'cerulean'
game 'rdr3'

rdr3_warning 'I acknowledge that this is a prerelease build of RedM, and I am aware my resources *will* become incompatible once RedM ships.'

name 'node7-input'
author 'NODE7 Development Studios'
description 'Standalone NODE7 RedM old-school book input system with expanded category presets, review-gated submission, and shared inventory item images.'
version '1.1.0'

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
