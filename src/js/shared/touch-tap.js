/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2014-present Raymond Hill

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

// Touches on the overlay of the element picker and of the element zapper,
// shared by both editions.

// Makes the handler of both `touchstart` and `touchend`. `onTap` gets what a
// click handler needs of the event; `onSwipe` (optional) gets the event and how
// far the finger went, for everything which is not a tap.
export const createTouchHandler = ({ onTap, onSwipe }) => {
    let startX = 0, startY = 0;
    let t0 = 0;
    return ev => {
        if ( ev.type === 'touchstart' ) {
            startX = ev.touches[0].screenX;
            startY = ev.touches[0].screenY;
            t0 = ev.timeStamp;
            return;
        }
        const touch = ev.changedTouches[0];
        const dx = touch.screenX - startX;
        const dy = touch.screenY - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // Interpret touch events as a tap if:
        // - Swipe is not valid; and
        // - The time between start and stop was less than 200ms.
        const duration = ev.timeStamp - t0;
        if ( distance < 32 && duration < 200 ) {
            onTap({
                type: 'touch',
                target: ev.target,
                clientX: touch.pageX,
                clientY: touch.pageY,
            });
            ev.preventDefault();
            return;
        }
        onSwipe?.(ev, { dx, dy, distance });
    };
};
