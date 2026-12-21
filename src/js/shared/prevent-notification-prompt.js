/*******************************************************************************

    Purgis - a comprehensive, efficient content blocker
    Copyright (C) 2026-present Purgis contributors

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see {http://www.gnu.org/licenses/}.

*/

// Runs in the page's own (MAIN) world at document_start. It stops a site from
// opening the "wants to show notifications" prompt while the user has not
// answered yet (permission is "default"):
//
// - Notification.requestPermission() settles with "default" and shows nothing,
//   which is what the site sees when the prompt is dismissed.
// - PushManager.subscribe() rejects with NotAllowedError, as it does after a
//   dismissed prompt.
//
// Once a site has been allowed or blocked (permission is not "default"), both
// calls go to the browser untouched, so notifications from sites that were
// already allowed keep arriving.
//
// MV2: src/js/scriptlet-filtering.js appends this file's text to the main-world
// code of every page. MV3: platform/mv3/extension/js/prevent-notification-prompt.js
// registers it as a MAIN-world content script. The file must stay one
// self-contained function call, because MV2 reads it as text.

(( ) => {
    const NativeNotification = self.Notification;
    if ( typeof NativeNotification !== 'function' ) { return; }

    const isUndecided = ( ) => {
        try {
            return NativeNotification.permission === 'default';
        } catch {
        }
        return false;
    };

    const wrap = (owner, name, handler) => {
        const original = owner?.[name];
        if ( typeof original !== 'function' ) { return; }
        try {
            // A Proxy keeps name, length and the native-looking toString().
            Object.defineProperty(owner, name, {
                configurable: true,
                enumerable: Object.getOwnPropertyDescriptor(owner, name)?.enumerable ?? false,
                value: new Proxy(original, {
                    apply(target, thisArg, args) {
                        if ( isUndecided() === false ) {
                            return Reflect.apply(target, thisArg, args);
                        }
                        return handler(args);
                    },
                }),
                writable: true,
            });
        } catch {
        }
    };

    wrap(NativeNotification, 'requestPermission', args => {
        const answer = Promise.resolve('default');
        const callback = args[0];
        if ( typeof callback === 'function' ) {
            answer.then(value => {
                try {
                    callback(value);
                } catch(reason) {
                    self.reportError?.(reason);
                }
            });
        }
        return answer;
    });

    wrap(self.PushManager?.prototype, 'subscribe', ( ) =>
        Promise.reject(new DOMException(
            'Registration failed - permission denied',
            'NotAllowedError'
        ))
    );
})();
