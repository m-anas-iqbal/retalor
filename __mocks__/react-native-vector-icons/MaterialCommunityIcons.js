const React = require('react');
const {Text} = require('react-native');

function MaterialCommunityIcons({name, size, color, style, ...props}) {
  return React.createElement(Text, {
    ...props,
    accessibilityRole: 'image',
    style: [style, {fontSize: size, color}],
  }, name);
}

module.exports = MaterialCommunityIcons;
module.exports.default = MaterialCommunityIcons;