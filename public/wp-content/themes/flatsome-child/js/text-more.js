jQuery(document).ready(function($) {
    // Find all elements with text-row- class
    $('[class*="text-row-"]').each(function() {
        var $element = $(this);
        var lineHeight = parseFloat($element.css('line-height'));
        var maxHeight = $element.height();

        // Add collapsed class
        $element.addClass('collapsed');

        // Check if content exceeds limit
        var collapsedHeight = $element.height();
        $element.removeClass('collapsed');
        var fullHeight = $element.height();
        $element.addClass('collapsed');

        // If content exceeds, add "Read more" button
        if (fullHeight > collapsedHeight + 5) {
            var $toggleBtn = $('<button class="text-row-toggle-btn button primary btn">Read more</button>');

            $toggleBtn.insertAfter($element);

            // Click event
            $toggleBtn.on('click', function(e) {
                e.preventDefault();

                if ($element.hasClass('collapsed')) {
                    // Expand
                    $element.removeClass('collapsed');
                    $(this).removeClass('primary').addClass('secondary');
                    $(this).text('Collapse');
                } else {
                    // Collapse
                    $element.addClass('collapsed');
                    $(this).removeClass('secondary').addClass('primary');
                    $(this).text('Read more');
                }
            });
        }
    });
});

// Empty class
class TextRowToggle {
}