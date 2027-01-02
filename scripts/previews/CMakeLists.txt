cmake_minimum_required(VERSION 3.24)
project(component_previews LANGUAGES CXX)

if (NOT CMAKE_CONFIGURATION_TYPES AND NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

find_package(HuxerUI CONFIG REQUIRED COMPONENTS static testing)
add_executable(component_previews main.cpp)
target_link_libraries(component_previews PRIVATE HuxerUI::testing)
target_compile_features(component_previews PRIVATE cxx_std_20)
set_target_properties(component_previews PROPERTIES RUNTIME_OUTPUT_DIRECTORY "$<1:${CMAKE_BINARY_DIR}>")
