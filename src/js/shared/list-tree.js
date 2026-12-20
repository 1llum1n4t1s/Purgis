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

// Pieces of the filter lists page which are the same in both editions: the
// tree of groups and lists, the counts of a group, the search. Each edition
// keeps how it gets the lists and how it names the fields of a list.

export const renderNumber = value => value.toLocaleString();

// 'used/total' of a group
export const renderNodeStats = (used, total) => {
    if ( isNaN(used) || isNaN(total) ) { return ''; }
    return `${renderNumber(used)}/${renderNumber(total)}`;
};

// `translate` is the `i18n$` of the edition
export const groupNameOf = (name, translate) => {
    const capitalized = `${name.charAt(0).toLocaleUpperCase()}${name.slice(1)}`;
    const groupName = translate(`3pGroup${name.charAt(0).toUpperCase()}${name.slice(1)}`);
    return groupName !== '' ? groupName : capitalized;
};

// Put a list in the tree of its group. `lists` is the `lists` of the group,
// `parentPath` the `parent` of the list ('A|B' for the group B in the group A),
// `newNode(name)` makes the details of a group which does not exist yet. A
// group is preferred when one of its lists is.
export const placeInTree = (lists, parentPath, listkey, listDetails, newNode) => {
    if ( typeof parentPath === 'string' ) {
        for ( const parent of parentPath.split('|') ) {
            if ( lists[parent] === undefined ) {
                lists[parent] = newNode(parent);
            }
            if ( listDetails.preferred === true ) {
                lists[parent].preferred = true;
            }
            lists = lists[parent].lists;
        }
    }
    lists[listkey] = listDetails;
};

// The entries of a group which are lists, and the ones which are selected, in
// the page. The edition says how to find them, since its markup differs.
export const selectionOfNode = (listNode, listSelector, selectedSelector) => ({
    selected: listNode.querySelectorAll(selectedSelector),
    all: listNode.querySelectorAll(listSelector),
});

// The text typed in the search field is not a regular expression
export const searchRegExpOf = pattern => {
    if ( pattern === '' ) { return null; }
    return new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
};

// The address of a list to import, as opposed to the key of a stock list
const reValidListURL = /^[a-z-]+:\/\/(?:\S+\/\S*|\/\S+)/m;

export const isListURL = text => reValidListURL.test(text);
