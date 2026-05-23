from PIL import Image
import sys

def clean_sheet(input_path, output_path):
    print(f"Cleaning player sheet: {input_path} -> {output_path}")
    im = Image.open(input_path).convert("RGBA")
    w, h = im.size
    
    frame_w, frame_h = 32, 40
    cols = w // frame_w
    rows = h // frame_h
    
    # Load pixel data
    pixels = im.load()
    
    # Process cell by cell
    for r in range(rows):
        for c in range(cols):
            # Coordinates of this cell
            x0 = c * frame_w
            y0 = r * frame_h
            x1 = x0 + frame_w
            y1 = y0 + frame_h
            
            # Flood fill from the cell borders
            visited = set()
            queue = []
            
            # Enqueue all boundary pixels of the cell
            for x in range(x0, x1):
                queue.append((x, y0))
                queue.append((x, y1 - 1))
                visited.add((x, y0))
                visited.add((x, y1 - 1))
            for y in range(y0, y1):
                queue.append((x0, y))
                queue.append((x1 - 1, y))
                visited.add((x0, y))
                visited.add((x1 - 1, y))
                
            # Background colors in this cell are close to the corner pixel
            corner_pixel = pixels[x0, y0][:3]
            
            def is_bg_color(color):
                # Distance to corner pixel
                r_diff = abs(color[0] - corner_pixel[0])
                g_diff = abs(color[1] - corner_pixel[1])
                b_diff = abs(color[2] - corner_pixel[2])
                dist = r_diff + g_diff + b_diff
                return dist < 45
            
            # BFS flood fill
            while queue:
                px, py = queue.pop(0)
                
                # Check if this pixel is close to background
                curr_color = pixels[px, py]
                if is_bg_color(curr_color):
                    # Set alpha to 0
                    pixels[px, py] = (curr_color[0], curr_color[1], curr_color[2], 0)
                    
                    # Enqueue neighbors within cell bounds
                    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        nx, ny = px + dx, py + dy
                        if x0 <= nx < x1 and y0 <= ny < y1:
                            if (nx, ny) not in visited:
                                visited.add((nx, ny))
                                queue.append((nx, ny))
                                
    im.save(output_path, "PNG")
    print("Cleaning complete!")

if __name__ == "__main__":
    clean_sheet(
        "assets/sprites/player/driftwalker_walk_strip.png",
        "assets/sprites/player/driftwalker_walk_strip.png"
    )
