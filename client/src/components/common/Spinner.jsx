const Spinner = ({ size = 'md', light = false }) => {
    const sizes = {
        sm: 'h-4 w-4 border-2',
        md: 'h-8 w-8 border-[3px]',
        lg: 'h-12 w-12 border-4',
    };

    return (
        <div className="flex justify-center items-center">
            <div
                className={`${sizes[size]} ${
                    light
                        ? 'border-cta-ink/30 border-t-cta-ink'
                        : 'border-border border-t-ink'
                } rounded-full animate-spin`}
            />
        </div>
    );
};

export default Spinner;
